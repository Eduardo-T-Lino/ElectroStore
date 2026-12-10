using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Inventory;

public static class InventoryEndpoints
{
    public sealed record StockInput(int Stock, Guid Version);
    public sealed record StockResponse(Guid ProductId, int Stock, Guid Version);

    public static void MapInventory(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/admin/inventory").WithTags("Estoque").RequireAuthorization("Admin");
        group.MapGet("/{id:guid}", Get).Produces<StockResponse>().ProducesProblem(404);
        group.MapPut("/{id:guid}", Update).Produces<StockResponse>().ProducesValidationProblem().ProducesProblem(404).ProducesProblem(409);
    }

    private static async Task<IResult> Get(Guid id, StoreDb db, CancellationToken cancellation)
    {
        var product = await db.Products.FindAsync([id], cancellation);
        return product is null ? Problems.Missing("Produto não encontrado.") : Results.Ok(new StockResponse(id, product.Stock, product.Version));
    }

    private static async Task<IResult> Update(Guid id, StockInput input, StoreDb db, CancellationToken cancellation)
    {
        if (input.Stock is < 0 or > 1000000) return Problems.Invalid("stock", "Informe um estoque entre 0 e 1.000.000.");
        var product = await db.Products.FindAsync([id], cancellation);
        if (product is null) return Problems.Missing("Produto não encontrado.");
        if (product.Version != input.Version) return Problems.Conflict("O estoque mudou. Consulte a versão vigente.");
        product.Stock = input.Stock;
        product.Version = Guid.NewGuid();
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateConcurrencyException) { return Problems.Conflict("O estoque mudou. Consulte a versão vigente."); }
        return Results.Ok(new StockResponse(id, product.Stock, product.Version));
    }
}
