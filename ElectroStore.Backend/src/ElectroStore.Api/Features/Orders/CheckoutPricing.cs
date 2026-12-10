namespace ElectroStore.Api.Features.Orders;

public sealed record CheckoutTotals(decimal Subtotal, decimal Discount, decimal Shipping, decimal Total);

public static class CheckoutPricing
{
    public const decimal FreeShippingAt = 999m;
    public const decimal DomesticShipping = 24.90m;

    public static CheckoutTotals Calculate(decimal subtotal, int couponPercent)
    {
        var discount = decimal.Round(subtotal * couponPercent / 100, 2, MidpointRounding.AwayFromZero);
        var shipping = subtotal >= FreeShippingAt ? 0 : DomesticShipping;
        return new(subtotal, discount, shipping, subtotal - discount + shipping);
    }
}
