using System.Text.Json;
using ElectroStore.Api.Features.Cart;
using ElectroStore.Api.Features.Categories;
using ElectroStore.Api.Features.Discounts;
using ElectroStore.Api.Features.Orders;
using ElectroStore.Api.Features.Products;
using ElectroStore.Api.Features.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ElectroStore.Api.Infrastructure;

public sealed class StoreDb(DbContextOptions<StoreDb> options) : DbContext(options)
{
    public DbSet<StoreUser> Users => Set<StoreUser>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductReview> ProductReviews => Set<ProductReview>();
    public DbSet<CartLine> CartLines => Set<CartLine>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<Order> Orders => Set<Order>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<StoreUser>(user =>
        {
            user.HasIndex(x => x.Email).IsUnique();
            user.HasIndex(x => x.NormalizedUsername).IsUnique();
            user.Property(x => x.SessionVersion).IsConcurrencyToken();
            StoreJson(user.Property(x => x.Address));
        });
        model.Entity<Category>().HasKey(x => x.Slug);
        model.Entity<Product>(product =>
        {
            product.HasIndex(x => x.Slug).IsUnique();
            product.HasIndex(x => new { x.CategorySlug, x.Active });
            product.Property(x => x.Version).IsConcurrencyToken();
            product.ToTable(table => table.HasCheckConstraint("CK_Products_Stock", "\"Stock\" >= 0"));
            product.HasOne<Category>().WithMany().HasForeignKey(x => x.CategorySlug).OnDelete(DeleteBehavior.Restrict);
            product.Property(x => x.Price).HasPrecision(12, 2);
            product.Property(x => x.CompareAtPrice).HasPrecision(12, 2);
            product.Property(x => x.Condition).HasDefaultValue("unspecified");
            StoreJson(product.Property(x => x.Images));
            StoreJson(product.Property(x => x.Specifications));
        });
        model.Entity<ProductReview>(review =>
        {
            review.HasIndex(x => new { x.ProductId, x.UserId }).IsUnique();
            review.HasIndex(x => new { x.ProductId, x.CreatedAt });
            review.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId);
            review.HasOne<StoreUser>().WithMany().HasForeignKey(x => x.UserId);
            review.Property(x => x.CreatedAt).HasConversion(x => x.UtcDateTime.Ticks, x => new DateTimeOffset(x, TimeSpan.Zero));
        });
        model.Entity<CartLine>(line =>
        {
            line.HasKey(x => new { x.UserId, x.ProductId });
            line.Property(x => x.Version).IsConcurrencyToken();
            line.HasOne<StoreUser>().WithMany().HasForeignKey(x => x.UserId);
            line.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<Coupon>(coupon =>
        {
            coupon.HasKey(x => x.Code);
            coupon.Property(x => x.Minimum).HasPrecision(12, 2);
        });
        model.Entity<Order>(order =>
        {
            order.HasIndex(x => new { x.UserId, x.RequestKey }).IsUnique();
            order.HasIndex(x => new { x.UserId, x.CreatedAt });
            order.HasOne<StoreUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            order.Property(x => x.CreatedAt).HasConversion(x => x.UtcDateTime.Ticks, x => new DateTimeOffset(x, TimeSpan.Zero));
            order.Property(x => x.Subtotal).HasPrecision(12, 2);
            order.Property(x => x.Discount).HasPrecision(12, 2);
            order.Property(x => x.Shipping).HasPrecision(12, 2);
            order.Property(x => x.Total).HasPrecision(12, 2);
            StoreJson(order.Property(x => x.Address));
            StoreJson(order.Property(x => x.Lines));
            StoreJson(order.Property(x => x.Payment));
        });

        // SQLite has no decimal ordering or comparison. Integer centavos keep it exact.
        if (Database.IsSqlite())
        {
            model.Entity<Product>().Property(x => x.Price).HasConversion(x => (long)(x * 100), x => x / 100m);
            model.Entity<Product>().Property(x => x.CompareAtPrice).HasConversion(x => (long)(x!.Value * 100), x => x / 100m);
        }
    }

    private static void StoreJson<T>(PropertyBuilder<T> property) where T : class
    {
        property.HasConversion(value => Serialize(value), value => Deserialize<T>(value));
        property.Metadata.SetValueComparer(new ValueComparer<T>(
            (left, right) => Serialize(left) == Serialize(right),
            value => Serialize(value).GetHashCode(StringComparison.Ordinal),
            value => Deserialize<T>(Serialize(value))));
    }

    private static string Serialize<T>(T value) => JsonSerializer.Serialize(value);
    private static T Deserialize<T>(string value) => JsonSerializer.Deserialize<T>(value)!;
}
