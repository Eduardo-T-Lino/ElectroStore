using System.Security.Claims;
using ElectroStore.Api.Features.Users;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public sealed class ProductReview
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ProductId { get; set; }
    public Guid UserId { get; set; }
    public int Rating { get; set; }
    public required string Comment { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed record ProductReviewInput(int Rating, string? Comment);
public sealed record ProductReviewResponse(Guid Id, string Author, int Rating, string Comment, DateTimeOffset CreatedAt, bool IsDemo = false);

internal static class ProductReviews
{
    public static void Map(RouteGroupBuilder catalog)
    {
        catalog.MapGet("/{slug}/reviews", List).Produces<ProductReviewResponse[]>().ProducesProblem(404)
            .WithSummary("Lista avaliações recentes de compradores e exemplos identificados quando a demonstração está ativa.");
        catalog.MapPost("/{slug}/reviews", Create).RequireAuthorization()
            .Produces<ProductReviewResponse>(201).ProducesValidationProblem().ProducesProblem(403)
            .ProducesProblem(404).ProducesProblem(409)
            .WithSummary("Publica uma avaliação de quem já comprou o produto.");
    }

    private static IQueryable<Product> ActiveProduct(StoreDb db, string slug) =>
        db.Products.AsNoTracking().Where(x => x.Active && x.Slug == slug);

    private static async Task<IResult> List(string slug, StoreDb db, IHostEnvironment environment,
        IConfiguration configuration, CancellationToken cancellation)
    {
        var product = await ActiveProduct(db, slug).Select(x => new { x.Id }).SingleOrDefaultAsync(cancellation);
        if (product is null) return Problems.Missing("Produto indisponível.");
        var reviews = await (from review in db.ProductReviews.AsNoTracking()
            join user in db.Users on review.UserId equals user.Id
            where review.ProductId == product.Id
            orderby review.CreatedAt descending, review.Id
            select new ProductReviewResponse(review.Id, user.Username, review.Rating, review.Comment, review.CreatedAt, false))
            .Take(30).ToArrayAsync(cancellation);
        if (environment.IsDevelopment() && configuration.GetValue<bool>("Seed:Demo"))
            return Results.Ok(reviews.Concat(DemoProductReviews.For(slug)).ToArray());
        return Results.Ok(reviews);
    }

    private static async Task<IResult> Create(string slug, ProductReviewInput input, ClaimsPrincipal principal,
        StoreDb db, TimeProvider clock, CancellationToken cancellation)
    {
        var comment = input.Comment?.Trim();
        if (input.Rating is < 1 or > 5)
            return Problems.Invalid("rating", "Escolha uma nota de 1 a 5.");
        if (comment is not { Length: >= 10 and <= 1000 })
            return Problems.Invalid("comment", "Escreva entre 10 e 1.000 caracteres.");

        var product = await ActiveProduct(db, slug).Select(x => new { x.Id }).SingleOrDefaultAsync(cancellation);
        if (product is null) return Problems.Missing("Produto indisponível.");
        var userId = principal.UserId();
        var author = await db.Users.AsNoTracking().Where(x => x.Id == userId)
            .Select(x => x.Username).SingleOrDefaultAsync(cancellation);
        if (author is null) return Results.Unauthorized();

        // As linhas do pedido são um retrato em JSON. Só lemos pedidos pertencentes à própria sessão.
        var orders = db.Orders.AsNoTracking().Where(x => x.UserId == userId).OrderByDescending(x => x.CreatedAt)
            .Select(x => new { x.Lines, x.Payment }).AsAsyncEnumerable();
        var purchased = false;
        await foreach (var order in orders.WithCancellation(cancellation))
        {
            if (order.Payment.Status != "approved" || !order.Lines.Any(line => line.ProductId == product.Id)) continue;
            purchased = true;
            break;
        }
        if (!purchased) return Results.Problem(statusCode: 403, detail: "Somente compradores deste produto podem avaliá-lo.");

        var review = new ProductReview
        {
            ProductId = product.Id, UserId = userId, Rating = input.Rating, Comment = comment, CreatedAt = clock.GetUtcNow(),
        };
        db.ProductReviews.Add(review);
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException exception) when (exception.IsUniqueViolation())
        {
            return Problems.Conflict("Você já avaliou este produto.");
        }
        return Results.Json(new ProductReviewResponse(review.Id, author, review.Rating, review.Comment, review.CreatedAt), statusCode: 201);
    }
}
