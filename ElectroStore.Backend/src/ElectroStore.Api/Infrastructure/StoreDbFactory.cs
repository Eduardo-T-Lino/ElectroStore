using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ElectroStore.Api.Infrastructure;

public sealed class StoreDbFactory : IDesignTimeDbContextFactory<StoreDb>
{
    public StoreDb CreateDbContext(string[] args)
    {
        var connection = Environment.GetEnvironmentVariable("ConnectionStrings__Store") ??
            "Host=localhost;Database=electrostore;Username=electrostore";
        return new StoreDb(new DbContextOptionsBuilder<StoreDb>().UseNpgsql(connection).Options);
    }
}
