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
        if (db.Database.IsSqlite())
        {
            if (!await db.Database.EnsureCreatedAsync()) await UpdateLocalSchema(db);
        }
        else if (config.GetValue("Database:MigrateOnStartup", local)) await db.Database.MigrateAsync();

        if (config.GetValue<bool>("Seed:Demo"))
        {
            if (!local) throw new InvalidOperationException("Demo seed is restricted to Development.");
            await SeedCatalog(db);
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

    private static async Task SeedCatalog(StoreDb db)
    {
        var categories = await db.Categories.Select(x => x.Slug).ToListAsync();
        db.Categories.AddRange(DemoCatalog.Categories.Where(x => !categories.Contains(x.Slug)));
        var products = DemoCatalog.Products();
        var slugs = products.Select(x => x.Slug).ToArray();
        var existing = await db.Products.Where(x => slugs.Contains(x.Slug)).ToDictionaryAsync(x => x.Slug);
        foreach (var sample in products)
        {
            if (!existing.TryGetValue(sample.Slug, out var saved))
            {
                db.Products.Add(sample);
                continue;
            }
            // Atualiza apenas os metadados ausentes nos itens fictícios já existentes.
            if (saved.Brand != sample.Brand || saved.Name != sample.Name) continue;
            saved.Details ??= sample.Details;
            if (saved.Condition == "unspecified") saved.Condition = sample.Condition;
            if (saved.Slug == "pc-gamer-voltx" && saved.Description ==
                "Desktop para jogar em QHD, com refrigeração a ar, painel lateral de vidro e iluminação âmbar.")
                saved.Description = sample.Description;
        }
        if (!await db.Coupons.AnyAsync(x => x.Code == "VOLTS10"))
            db.Coupons.Add(new Coupon { Code = "VOLTS10", Percent = 10, Minimum = 150m });
        await db.SaveChangesAsync();
    }

    private static async Task UpdateLocalSchema(StoreDb db)
    {
        // SQLite local usa EnsureCreated. Esta atualização aditiva mantém arquivos criados antes desta entrega.
        await using var transaction = await db.Database.BeginTransactionAsync();
        var columns = await db.Database.SqlQueryRaw<string>("SELECT name AS Value FROM pragma_table_info('Products')").ToListAsync();
        if (!columns.Contains("Details"))
            await db.Database.ExecuteSqlRawAsync("ALTER TABLE Products ADD COLUMN Details TEXT NULL");
        if (!columns.Contains("Condition"))
            await db.Database.ExecuteSqlRawAsync("ALTER TABLE Products ADD COLUMN Condition TEXT NOT NULL DEFAULT 'unspecified'");
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS ProductReviews (
                Id TEXT NOT NULL PRIMARY KEY,
                ProductId TEXT NOT NULL REFERENCES Products (Id) ON DELETE CASCADE,
                UserId TEXT NOT NULL REFERENCES Users (Id) ON DELETE CASCADE,
                Rating INTEGER NOT NULL,
                Comment TEXT NOT NULL,
                CreatedAt INTEGER NOT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_ProductReviews_ProductId_UserId ON ProductReviews (ProductId, UserId);
            CREATE INDEX IF NOT EXISTS IX_ProductReviews_ProductId_CreatedAt ON ProductReviews (ProductId, CreatedAt);
            CREATE INDEX IF NOT EXISTS IX_ProductReviews_UserId ON ProductReviews (UserId);
            """);
        await transaction.CommitAsync();
    }
}
