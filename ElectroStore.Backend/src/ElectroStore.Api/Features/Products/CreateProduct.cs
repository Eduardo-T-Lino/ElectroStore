using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public static class CreateProduct
{
    public static async Task<IResult> Handle(ProductInput input, StoreDb db, CancellationToken cancellation)
    {
        if (await ProductEndpoints.Validate(input, db, cancellation) is { } error) return error;
        var product = new Product { Slug = input.Slug, Name = input.Name, Brand = input.Brand, Description = input.Description, CategorySlug = input.CategorySlug };
        ProductEndpoints.Apply(product, input);
        db.Products.Add(product);
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation()) { return Problems.Conflict("Já existe um produto com esse identificador."); }
        return Results.CreatedAtRoute("GetProduct", new { slug = product.Slug }, ProductResponse.From(product));
    }
}
