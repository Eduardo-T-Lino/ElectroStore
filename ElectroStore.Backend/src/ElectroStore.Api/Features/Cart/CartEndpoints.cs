using System.Security.Claims;
using ElectroStore.Api.Features.Products;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Cart;

public sealed record CartItem(ProductResponse Product, int Quantity, bool Available);
public sealed record CartResponse(CartItem[] Items, decimal Subtotal)
{
    public static CartResponse From(IEnumerable<CartLine> lines)
    {
        var items = lines.Select(x => new CartItem(ProductResponse.From(x.Product), x.Quantity,
            x.Product.Active && x.Quantity <= x.Product.Stock)).ToArray();
        return new(items, items.Sum(x => x.Quantity * x.Product.Price));
    }
}

public static class CartEndpoints
{
    public sealed record QuantityInput(int Quantity);
    public sealed record MergeItem(Guid ProductId, int Quantity);
    public sealed record MergeInput(MergeItem[] Items);
    public sealed record MergeResponse(CartResponse Cart, Guid[] AdjustedProductIds);

    public static void MapCart(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/cart").RequireAuthorization().WithTags("Carrinho");
        group.MapGet("", Get).Produces<CartResponse>();
        group.MapPut("/items/{productId:guid}", Set).Produces<CartResponse>().ProducesValidationProblem().ProducesProblem(409);
        group.MapDelete("/items/{productId:guid}", Remove).Produces<CartResponse>().ProducesProblem(409);
        group.MapPost("/merge", Merge).Produces<MergeResponse>().ProducesValidationProblem().ProducesProblem(409);
    }

    internal static IQueryable<CartLine> Lines(StoreDb db, Guid userId) =>
        db.CartLines.Include(x => x.Product).Where(x => x.UserId == userId).OrderBy(x => x.Product.Name);

    private static async Task<CartResponse> Read(StoreDb db, Guid userId, CancellationToken cancellation) =>
        CartResponse.From(await Lines(db, userId).AsNoTracking().ToArrayAsync(cancellation));

    private static async Task<IResult> Get(ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation) =>
        Results.Ok(await Read(db, principal.UserId(), cancellation));

    private static async Task<IResult> Set(Guid productId, QuantityInput input, ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        if (input.Quantity is < 1 or > 99) return Problems.Invalid("quantity", "Selecione de 1 a 99 unidades.");
        var userId = principal.UserId();
        var product = await db.Products.AsNoTracking().SingleOrDefaultAsync(x => x.Id == productId && x.Active, cancellation);
        if (product is null || product.Stock < input.Quantity)
            return Problems.Conflict("A quantidade solicitada não está disponível.");
        var line = await db.CartLines.FindAsync([userId, productId], cancellation);
        if (line is null)
            db.CartLines.Add(new CartLine { UserId = userId, ProductId = productId, Quantity = input.Quantity });
        else
        {
            line.Quantity = input.Quantity;
            line.Version = Guid.NewGuid();
        }
        return await Save(db, userId, cancellation);
    }

    private static async Task<IResult> Remove(Guid productId, ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        var userId = principal.UserId();
        var line = await db.CartLines.FindAsync([userId, productId], cancellation);
        if (line is not null) db.CartLines.Remove(line);
        return await Save(db, userId, cancellation);
    }

    private static async Task<IResult> Save(StoreDb db, Guid userId, CancellationToken cancellation)
    {
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException || ex.IsUniqueViolation())
        {
            return Problems.Conflict("O carrinho mudou. Recarregue e tente novamente.");
        }
        return Results.Ok(await Read(db, userId, cancellation));
    }

    private static async Task<IResult> Merge(MergeInput input, ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        if (input.Items is null || input.Items.Length > 100 || input.Items.Any(x => x is null || x.Quantity is < 1 or > 99))
            return Problems.Invalid("items", "Verifique as quantidades dos itens.");
        var userId = principal.UserId();
        var incoming = input.Items.GroupBy(x => x.ProductId).ToDictionary(x => x.Key, x => x.Max(line => line.Quantity));
        var products = await db.Products.AsNoTracking().Where(x => incoming.Keys.ToArray().Contains(x.Id) && x.Active)
            .ToDictionaryAsync(x => x.Id, cancellation);
        var current = await db.CartLines.Where(x => x.UserId == userId).ToDictionaryAsync(x => x.ProductId, cancellation);
        var adjusted = new List<Guid>();
        foreach (var (id, desired) in incoming)
        {
            if (!products.TryGetValue(id, out var product) || product.Stock < desired) adjusted.Add(id);
            if (product is null || product.Stock == 0) continue;
            var quantity = Math.Min(product.Stock, desired);
            if (!current.TryGetValue(id, out var line))
                db.CartLines.Add(new CartLine { UserId = userId, ProductId = id, Quantity = quantity });
            else if (quantity > line.Quantity)
            {
                line.Quantity = quantity;
                line.Version = Guid.NewGuid();
            }
        }
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException || ex.IsUniqueViolation())
        {
            return Problems.Conflict("O carrinho mudou. Tente sincronizar novamente.");
        }
        return Results.Ok(new MergeResponse(await Read(db, userId, cancellation), [.. adjusted]));
    }
}
