using System.Text.RegularExpressions;
using ElectroStore.Api.Features.Orders;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Products;

public sealed record ProductShippingQuote(string PostalCode, int Quantity, decimal Subtotal, decimal Shipping, bool Simulated);

internal static partial class QuoteProductShipping
{
    public static async Task<IResult> Handle(string slug, string? postalCode, int? quantity, StoreDb db,
        CancellationToken cancellation)
    {
        if (postalCode is null || !PostalCodePattern().IsMatch(postalCode))
            return Problems.Invalid("postalCode", "Informe um CEP brasileiro com oito dígitos.");
        var units = quantity ?? 1;
        if (units is < 1 or > 99)
            return Problems.Invalid("quantity", "Informe uma quantidade entre 1 e 99.");

        var product = await db.Products.AsNoTracking().Where(x => x.Active && x.Slug == slug)
            .Select(x => new { x.Price, x.Stock }).SingleOrDefaultAsync(cancellation);
        if (product is null) return Problems.Missing("Produto indisponível.");
        if (units > product.Stock) return Problems.Conflict("A quantidade informada supera o estoque disponível.");

        // O CEP valida o formato da consulta. O preço usa a regra nacional do checkout simulado.
        var totals = CheckoutPricing.Calculate(product.Price * units, 0);
        return Results.Ok(new ProductShippingQuote(postalCode.Replace("-", ""), units, totals.Subtotal, totals.Shipping, true));
    }

    [GeneratedRegex(@"\A[0-9]{5}-?[0-9]{3}\z")]
    private static partial Regex PostalCodePattern();
}
