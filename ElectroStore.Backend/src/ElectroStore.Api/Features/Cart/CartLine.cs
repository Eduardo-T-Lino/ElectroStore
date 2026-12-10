using ElectroStore.Api.Features.Products;

namespace ElectroStore.Api.Features.Cart;

public sealed class CartLine
{
    public Guid UserId { get; set; }
    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public int Quantity { get; set; }
    public Guid Version { get; set; } = Guid.NewGuid();
}
