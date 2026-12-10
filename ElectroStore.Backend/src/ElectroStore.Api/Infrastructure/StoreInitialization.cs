using ElectroStore.Api.Features.Discounts;
using ElectroStore.Api.Features.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Infrastructure;

internal static class StoreInitialization
{
    public static async Task InitializeAsync(IServiceProvider services, IConfiguration config, bool local)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<StoreDb>();
        if (db.Database.IsSqlite()) await db.Database.EnsureCreatedAsync();
        else if (config.GetValue("Database:MigrateOnStartup", local)) await db.Database.MigrateAsync();

        if (config.GetValue<bool>("Seed:Demo"))
        {
            if (!local) throw new InvalidOperationException("Demo seed is restricted to Development.");
            if (!await db.Categories.AnyAsync())
            {
                db.Categories.AddRange(DemoCatalog.Categories);
                db.Products.AddRange(DemoCatalog.Products());
                db.Coupons.Add(new Coupon { Code = "VOLTS10", Percent = 10, Minimum = 150m });
                await db.SaveChangesAsync();
            }
        }

        var email = config["Seed:AdminEmail"]?.Trim().ToLowerInvariant();
        var password = config["Seed:AdminPassword"];
        if (!string.IsNullOrWhiteSpace(email) && !string.IsNullOrEmpty(password) && !await db.Users.AnyAsync(x => x.Email == email))
        {
            if (password.Length < 12) throw new InvalidOperationException("Seed admin password must have at least 12 characters.");
            var user = new StoreUser
            {
                Email = email, Username = "AdminElectroStore", NormalizedUsername = "ADMINELECTROSTORE",
                Phone = "00000000000", Address = new("00000000", "", "", "Brasil", "", "", null, ""), Role = "Admin"
            };
            user.PasswordHash = scope.ServiceProvider.GetRequiredService<IPasswordHasher<StoreUser>>().HashPassword(user, password);
            db.Users.Add(user);
            await db.SaveChangesAsync();
        }
    }
}
