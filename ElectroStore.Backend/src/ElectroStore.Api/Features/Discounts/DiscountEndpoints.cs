using ElectroStore.Api.Features.Products;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Discounts;

public static class DiscountEndpoints
{
    public sealed record CouponInput(int Percent, decimal Minimum, DateTimeOffset? ExpiresAt, bool Active);

    public static void MapDiscounts(this RouteGroupBuilder api) =>
        api.MapPut("/admin/discounts/{code}", Save).RequireAuthorization("Admin").WithTags("Descontos")
            .Produces<Coupon>().ProducesValidationProblem().ProducesProblem(409);

    internal static string? Normalize(string? code) => string.IsNullOrWhiteSpace(code) ? null : code.Trim().ToUpperInvariant();

    private static async Task<IResult> Save(string code, CouponInput input, StoreDb db, CancellationToken cancellation)
    {
        code = Normalize(code) ?? "";
        if (code.Length is < 3 or > 24 || code.Any(x => !char.IsAsciiLetterOrDigit(x) && x != '-'))
            return Problems.Invalid("code", "Use de 3 a 24 caracteres, entre letras, números e hífens.");
        if (input.Percent is < 1 or > 90 || !ProductEndpoints.ValidMoney(input.Minimum))
            return Problems.Invalid("percent", "Informe um desconto entre 1% e 90% e um valor mínimo válido.");
        var coupon = await db.Coupons.FindAsync([code], cancellation);
        if (coupon is null)
        {
            coupon = new Coupon { Code = code };
            db.Coupons.Add(coupon);
        }
        coupon.Percent = input.Percent;
        coupon.Minimum = input.Minimum;
        coupon.ExpiresAt = input.ExpiresAt?.ToUniversalTime();
        coupon.Active = input.Active;
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation()) { return Problems.Conflict("O cupom foi cadastrado durante a operação. Tente novamente."); }
        return Results.Ok(coupon);
    }
}
