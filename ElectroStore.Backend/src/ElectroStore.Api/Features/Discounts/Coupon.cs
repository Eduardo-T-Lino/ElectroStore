namespace ElectroStore.Api.Features.Discounts;

public sealed class Coupon
{
    public required string Code { get; set; }
    public int Percent { get; set; }
    public decimal Minimum { get; set; }
    public DateTimeOffset? ExpiresAt { get; set; }
    public bool Active { get; set; } = true;

    public bool CanApply(decimal subtotal, DateTimeOffset now) =>
        Active && subtotal >= Minimum && (ExpiresAt is null || ExpiresAt > now);
}
