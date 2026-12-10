using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public sealed record ProductPage(ProductResponse[] Items, int Total, int Page, int PageSize);

public static class ListProducts
{
    public static async Task<IResult> Handle(StoreDb db, CancellationToken cancellation,
        string? q, string? category, bool featured = false, bool offers = false, string sort = "featured",
        int page = 1, int pageSize = 12)
    {
        if (page is < 1 or > 10000 || pageSize is < 1 or > 48 || q?.Length > 100 ||
            sort is not ("featured" or "price-asc" or "price-desc" or "name"))
            return Problems.Invalid("filters", "Verifique os parâmetros de busca e paginação.");

        var products = db.Products.AsNoTracking().Where(x => x.Active);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var terms = q.Trim().ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            foreach (var term in terms)
                products = products.Where(x => x.Name.ToLower().Contains(term) || x.Brand.ToLower().Contains(term) ||
                    x.Description.ToLower().Contains(term));
        }
        if (!string.IsNullOrWhiteSpace(category)) products = products.Where(x => x.CategorySlug == category);
        if (featured) products = products.Where(x => x.Featured);
        if (offers) products = products.Where(x => x.CompareAtPrice > x.Price);
        var sorted = sort switch
        {
            "price-asc" => products.OrderBy(x => x.Price).ThenBy(x => x.Name),
            "price-desc" => products.OrderByDescending(x => x.Price).ThenBy(x => x.Name),
            "name" => products.OrderBy(x => x.Name),
            _ => products.OrderByDescending(x => x.Featured).ThenBy(x => x.SortOrder).ThenBy(x => x.Name)
        };
        var total = await products.CountAsync(cancellation);
        var data = await sorted.ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToArrayAsync(cancellation);
        return Results.Ok(new ProductPage(data.Select(ProductResponse.From).ToArray(), total, page, pageSize));
    }
}
