namespace ElectroStore.Api.Features.Products;

public sealed class Product
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid Version { get; set; } = Guid.NewGuid();
    public required string Slug { get; set; }
    public required string Name { get; set; }
    public required string Brand { get; set; }
    public required string Description { get; set; }
    public string? Details { get; set; }
    public string Condition { get; set; } = "unspecified";
    public required string CategorySlug { get; set; }
    public decimal Price { get; set; }
    public decimal? CompareAtPrice { get; set; }
    public int Stock { get; set; }
    public bool Featured { get; set; }
    public bool Active { get; set; } = true;
    public int SortOrder { get; set; } = 100;
    public string[] Images { get; set; } = [];
    public Dictionary<string, string> Specifications { get; set; } = new();
}
