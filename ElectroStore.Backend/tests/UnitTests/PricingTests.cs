using ElectroStore.Api.Features.Discounts;
using ElectroStore.Api.Features.Orders;
using Xunit;

namespace ElectroStore.UnitTests;

public sealed class PricingTests
{
    [Fact]
    public void RoundsTheDiscountInCentavos()
    {
        var totals = CheckoutPricing.Calculate(279.95m, 10);
        Assert.Equal(28m, totals.Discount);
        Assert.Equal(24.90m, totals.Shipping);
        Assert.Equal(276.85m, totals.Total);
    }

    [Fact]
    public void AppliesFreeShippingAtTheDisplayedSubtotalBeforeCoupon()
    {
        var totals = CheckoutPricing.Calculate(999m, 10);
        Assert.Equal(0m, totals.Shipping);
        Assert.Equal(899.10m, totals.Total);
    }

    [Fact]
    public void CouponExpiresAtTheSpecifiedInstantAndChecksTheMinimum()
    {
        var expiry = new DateTimeOffset(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
        var coupon = new Coupon { Code = "TESTE", Minimum = 150m, Active = true, ExpiresAt = expiry };
        Assert.True(coupon.CanApply(150m, expiry.AddSeconds(-1)));
        Assert.False(coupon.CanApply(149.99m, expiry.AddSeconds(-1)));
        Assert.False(coupon.CanApply(150m, expiry));
    }
}
