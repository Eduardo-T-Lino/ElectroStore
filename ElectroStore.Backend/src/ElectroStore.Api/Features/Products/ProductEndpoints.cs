using System.Text.RegularExpressions;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public sealed record ProductResponse(Guid Id, string Slug, string Name, string Brand, string Description,
    string CategorySlug, decimal Price, decimal? CompareAtPrice, int Stock, bool Featured, string[] Images,
    Dictionary<string, string> Specifications, string Condition, string? Details)
{
    public static ProductResponse From(Product product) => new(product.Id, product.Slug, product.Name,
        product.Brand, product.Description, product.CategorySlug, product.Price, product.CompareAtPrice,
        product.Stock, product.Featured, product.Images, product.Specifications, product.Condition, product.Details);
}

public sealed record ProductInput(string Slug, string Name, string Brand, string Description, string CategorySlug,
    decimal Price, decimal? CompareAtPrice, bool Featured, bool Active, int SortOrder, string[] Images,
    Dictionary<string, string> Specifications, string? Condition = null, string? Details = null);

public static partial class ProductEndpoints
{
    public static void MapProducts(this RouteGroupBuilder api)
    {
        var catalog = api.MapGroup("/products").WithTags("Produtos");
        catalog.MapGet("", ListProducts.Handle).Produces<ProductPage>().ProducesValidationProblem();
        catalog.MapGet("/{slug}", GetProduct.Handle).WithName("GetProduct").Produces<ProductResponse>().ProducesProblem(404);
        catalog.MapGet("/{slug}/shipping", QuoteProductShipping.Handle).Produces<ProductShippingQuote>()
            .ProducesValidationProblem().ProducesProblem(404).ProducesProblem(409)
            .WithSummary("Simula o frete por CEP para a quantidade do produto.");
        ProductReviews.Map(catalog);
        var admin = api.MapGroup("/admin/products").RequireAuthorization("Admin").WithTags("Administração");
        admin.MapPost("", CreateProduct.Handle).Produces<ProductResponse>(201).ProducesValidationProblem().ProducesProblem(409);
        admin.MapPut("/{id:guid}", UpdateProduct.Handle).Produces<ProductResponse>().ProducesValidationProblem().ProducesProblem(404).ProducesProblem(409);
    }

    public static async Task<IResult?> Validate(ProductInput input, StoreDb db, CancellationToken cancellation)
    {
        if (input.Slug is not { Length: >= 3 and <= 100 } || !SlugPattern().IsMatch(input.Slug))
            return Problems.Invalid("slug", "Use um identificador com letras minúsculas, números e hífens.");
        if (!ValidText(input.Name, 120) || !ValidText(input.Brand, 80) || !ValidText(input.Description, 2000))
            return Problems.Invalid("name", "Preencha nome, marca e descrição dentro dos limites permitidos.");
        if (input.Details is { Length: > 4000 })
            return Problems.Invalid("details", "Use até 4.000 caracteres nos detalhes.");
        if (input.Condition is not (null or "new" or "used" or "refurbished" or "unspecified"))
            return Problems.Invalid("condition", "Informe uma condição válida para o produto.");
        if (!ValidMoney(input.Price) || input.Price == 0 ||
            (input.CompareAtPrice is { } previous && (!ValidMoney(previous) || previous <= input.Price)))
            return Problems.Invalid("price", "O preço deve ser positivo e menor que o preço anterior, quando informado.");
        if (input.Images is not { Length: >= 1 and <= 8 } || input.Images.Any(x => !ValidImage(x)))
            return Problems.Invalid("images", "Informe de 1 a 8 URLs HTTPS ou caminhos locais em /media/.");
        if (input.Specifications is null || input.Specifications.Count > 40 ||
            input.Specifications.Any(x => !ValidText(x.Key, 80) || !ValidText(x.Value, 250)))
            return Problems.Invalid("specifications", "Informe até 40 especificações válidas.");
        if (!await db.Categories.AnyAsync(x => x.Slug == input.CategorySlug, cancellation))
            return Problems.Invalid("categorySlug", "A categoria informada não existe.");
        return null;
    }

    internal static bool ValidMoney(decimal value) => value is >= 0 and <= 1000000 && decimal.Round(value, 2) == value;

    private static bool ValidText(string? value, int limit) => !string.IsNullOrWhiteSpace(value) && value.Length <= limit;

    private static bool ValidImage(string? value) => value is { Length: > 0 and <= 500 } &&
        (MediaPattern().IsMatch(value) || Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
            uri.Scheme == Uri.UriSchemeHttps && string.IsNullOrEmpty(uri.UserInfo));

    internal static void Apply(Product product, ProductInput input)
    {
        product.Slug = input.Slug;
        product.Name = input.Name.Trim();
        product.Brand = input.Brand.Trim();
        product.Description = input.Description.Trim();
        if (input.Details is not null) product.Details = input.Details.Trim() is { Length: > 0 } details ? details : null;
        if (input.Condition is not null) product.Condition = input.Condition;
        product.CategorySlug = input.CategorySlug;
        product.Price = input.Price;
        product.CompareAtPrice = input.CompareAtPrice;
        product.Featured = input.Featured;
        product.Active = input.Active;
        product.SortOrder = input.SortOrder;
        product.Images = input.Images;
        product.Specifications = input.Specifications;
        product.Version = Guid.NewGuid();
    }

    [GeneratedRegex(@"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex SlugPattern();

    [GeneratedRegex(@"^/media/[a-zA-Z0-9_-]+\.(webp|png|jpe?g)$")]
    private static partial Regex MediaPattern();
}
