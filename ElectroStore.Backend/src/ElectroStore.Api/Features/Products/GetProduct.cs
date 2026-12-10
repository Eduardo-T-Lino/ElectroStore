using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public static class GetProduct
{
    public static async Task<IResult> Handle(string slug, StoreDb db, CancellationToken cancellation)
    {
        var product = await db.Products.AsNoTracking().SingleOrDefaultAsync(x => x.Active && x.Slug == slug, cancellation);
        return product is null ? Problems.Missing("Produto indisponível.") : Results.Ok(ProductResponse.From(product));
    }
}
