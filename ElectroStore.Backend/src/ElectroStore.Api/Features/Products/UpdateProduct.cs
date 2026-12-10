using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public static class UpdateProduct
{
    public static async Task<IResult> Handle(Guid id, ProductInput input, StoreDb db, CancellationToken cancellation)
    {
        var product = await db.Products.FindAsync([id], cancellation);
        if (product is null) return Problems.Missing("Produto não encontrado.");
        if (await ProductEndpoints.Validate(input, db, cancellation) is { } error) return error;
        ProductEndpoints.Apply(product, input);
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateConcurrencyException) { return Problems.Conflict("O produto mudou. Atualize os dados e tente novamente."); }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation()) { return Problems.Conflict("Já existe um produto com esse identificador."); }
        return Results.Ok(ProductResponse.From(product));
    }
}
