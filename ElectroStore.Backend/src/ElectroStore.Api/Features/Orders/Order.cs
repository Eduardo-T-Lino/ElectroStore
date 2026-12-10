using ElectroStore.Api.Features.Payments;
using ElectroStore.Api.Features.Users;

namespace ElectroStore.Api.Features.Orders;

public sealed record OrderLine(Guid ProductId, string Name, int Quantity, decimal UnitPrice);

public sealed class Order
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid RequestKey { get; set; }
    public required Address Address { get; set; }
    public required OrderLine[] Lines { get; set; }
    public decimal Subtotal { get; set; }
    public decimal Discount { get; set; }
    public decimal Shipping { get; set; }
    public decimal Total { get; set; }
    public string? CouponCode { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public required Payment Payment { get; set; }
}
