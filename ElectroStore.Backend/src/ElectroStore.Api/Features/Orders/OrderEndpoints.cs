using System.Security.Claims;
using ElectroStore.Api.Features.Cart;
using ElectroStore.Api.Features.Discounts;
using ElectroStore.Api.Features.Payments;
using ElectroStore.Api.Features.Users;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Orders;

public sealed record OrderResponse(Guid Id, Address Address, OrderLine[] Lines, decimal Subtotal, decimal Discount,
    decimal Shipping, decimal Total, string? CouponCode, DateTimeOffset CreatedAt, Payment Payment)
{
    public static OrderResponse From(Order order) =>
        new(order.Id, order.Address, order.Lines, order.Subtotal, order.Discount, order.Shipping,
            order.Total, order.CouponCode, order.CreatedAt, order.Payment);
}

public static class OrderEndpoints
{
    public sealed record QuoteInput(string? CouponCode);
    public sealed record CheckoutInput(Guid RequestKey, string Method, string? CouponCode, decimal ExpectedTotal);

    public static void MapOrders(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/orders").RequireAuthorization().WithTags("Pedidos");
        group.MapPost("/quote", Quote).Produces<CheckoutTotals>().ProducesValidationProblem().ProducesProblem(409);
        group.MapPost("", Checkout).Produces<OrderResponse>(201).ProducesValidationProblem().ProducesProblem(409);
        group.MapGet("", List).Produces<OrderResponse[]>();
        group.MapGet("/{id:guid}", Get).WithName("GetOrder").Produces<OrderResponse>().ProducesProblem(404);
    }

    private static async Task<IResult> Quote(QuoteInput input, ClaimsPrincipal principal, StoreDb db,
        TimeProvider clock, CancellationToken cancellation)
    {
        var userId = principal.UserId();
        var lines = await CartEndpoints.Lines(db, userId).AsNoTracking().ToArrayAsync(cancellation);
        var address = (await db.Users.FindAsync([userId], cancellation))?.Address;
        var result = await Price(lines, address, DiscountEndpoints.Normalize(input.CouponCode), db, clock.GetUtcNow(), cancellation);
        return result.Error ?? Results.Ok(result.Totals);
    }

    private static async Task<IResult> Checkout(CheckoutInput input, ClaimsPrincipal principal, StoreDb db,
        TimeProvider clock, CancellationToken cancellation)
    {
        if (input.RequestKey == Guid.Empty) return Problems.Invalid("requestKey", "Informe um identificador único de operação.");
        if (!Payment.Accepts(input.Method)) return Problems.Invalid("method", "Escolha Pix ou cartão simulado.");
        var userId = principal.UserId();
        var coupon = DiscountEndpoints.Normalize(input.CouponCode);
        var existing = await FindRequest(db, userId, input.RequestKey, cancellation);
        if (existing is not null) return Replay(existing, input, coupon);
        var lines = await CartEndpoints.Lines(db, userId).ToArrayAsync(cancellation);
        var address = (await db.Users.FindAsync([userId], cancellation))?.Address;
        var now = clock.GetUtcNow();
        var priced = await Price(lines, address, coupon, db, now, cancellation);
        if (priced.Error is not null)
        {
            existing = await FindRequest(db, userId, input.RequestKey, cancellation);
            return existing is not null ? Replay(existing, input, coupon) : priced.Error;
        }

        var total = priced.Totals!;
        if (input.ExpectedTotal != total.Total)
            return Problems.Conflict("O valor mudou. Atualize a prévia e confirme novamente.");

        foreach (var line in lines)
        {
            line.Product.Stock -= line.Quantity;
            line.Product.Version = Guid.NewGuid();
        }
        var order = new Order
        {
            UserId = userId, RequestKey = input.RequestKey, Address = address!, CreatedAt = now, CouponCode = coupon,
            Lines = lines.Select(x => new OrderLine(x.ProductId, x.Product.Name, x.Quantity, x.Product.Price)).ToArray(),
            Subtotal = total.Subtotal, Discount = total.Discount, Shipping = total.Shipping, Total = total.Total,
            Payment = Payment.Simulate(input.Method)
        };
        db.Orders.Add(order);
        db.CartLines.RemoveRange(lines);
        // EF Core uses a single transaction for the insert, inventory updates and cart removal.
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException || ex.IsUniqueViolation())
        {
            db.ChangeTracker.Clear();
            existing = await FindRequest(db, userId, input.RequestKey, cancellation);
            return existing is not null ? Replay(existing, input, coupon) :
                Problems.Conflict("O estoque ou o carrinho mudou. Atualize a prévia antes de tentar novamente.");
        }
        return Results.CreatedAtRoute("GetOrder", new { id = order.Id }, OrderResponse.From(order));
    }

    private static async Task<(CheckoutTotals? Totals, IResult? Error)> Price(CartLine[] lines, Address? address,
        string? code, StoreDb db, DateTimeOffset now, CancellationToken cancellation)
    {
        if (lines.Length == 0) return (null, Problems.Conflict("Adicione produtos ao carrinho."));
        if (lines.Any(x => !x.Product.Active || x.Quantity > x.Product.Stock))
            return (null, Problems.Conflict("Há itens indisponíveis. Ajuste o carrinho para continuar."));
        if (address is null || !address.Country.Equals("Brasil", StringComparison.OrdinalIgnoreCase))
            return (null, Problems.Invalid("country", "A entrega está disponível para endereços no Brasil."));
        var subtotal = lines.Sum(x => x.Quantity * x.Product.Price);
        if (code is null) return (CheckoutPricing.Calculate(subtotal, 0), null);
        if (code.Length > 24) return (null, Problems.Invalid("couponCode", "O cupom informado é inválido."));
        var coupon = await db.Coupons.AsNoTracking().SingleOrDefaultAsync(x => x.Code == code, cancellation);
        return coupon?.CanApply(subtotal, now) == true
            ? (CheckoutPricing.Calculate(subtotal, coupon.Percent), null)
            : (null, Problems.Invalid("couponCode", "O cupom está indisponível ou o pedido não atingiu o valor mínimo."));
    }

    private static Task<Order?> FindRequest(StoreDb db, Guid userId, Guid requestKey, CancellationToken cancellation) =>
        db.Orders.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == userId && x.RequestKey == requestKey, cancellation);

    private static IResult Replay(Order order, CheckoutInput input, string? coupon) =>
        order.Payment.Method == input.Method && order.CouponCode == coupon && order.Total == input.ExpectedTotal
            ? Results.CreatedAtRoute("GetOrder", new { id = order.Id }, OrderResponse.From(order))
            : Problems.Conflict("Este identificador já foi usado em um pedido com outros dados.");

    private static async Task<IResult> List(ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        var userId = principal.UserId();
        var orders = await db.Orders.AsNoTracking().Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Take(50).ToArrayAsync(cancellation);
        return Results.Ok(orders.Select(OrderResponse.From).ToArray());
    }

    private static async Task<IResult> Get(Guid id, ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        var userId = principal.UserId();
        var order = await db.Orders.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, cancellation);
        return order is null ? Problems.Missing("Pedido não encontrado.") : Results.Ok(OrderResponse.From(order));
    }
}
