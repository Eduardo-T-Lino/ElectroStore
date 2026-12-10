using System.Text.Json;
using ElectroStore.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using StackExchange.Redis;

namespace ElectroStore.Api.Features.Categories;

public static class CategoryEndpoints
{
    public static void MapCategories(this RouteGroupBuilder api) =>
        api.MapGet("/categories", List).WithTags("Categorias").Produces<Category[]>();

    private static async Task<IResult> List(StoreDb db, IDistributedCache cache, ILoggerFactory logs, CancellationToken cancellation)
    {
        const string key = "categories:v1";
        var logger = logs.CreateLogger("CategoriesCache");
        try
        {
            var cached = await cache.GetAsync(key, cancellation);
            if (cached is not null && JsonSerializer.Deserialize<Category[]>(cached) is { } categories)
                return Results.Ok(categories);
        }
        catch (Exception ex) when (ex is RedisException or JsonException)
        {
            logger.LogWarning("Leitura do cache de categorias indisponível. Consultando o banco.");
        }

        var result = await db.Categories.AsNoTracking().OrderBy(x => x.Position).ToArrayAsync(cancellation);
        try
        {
            await cache.SetAsync(key, JsonSerializer.SerializeToUtf8Bytes(result),
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5) }, cancellation);
        }
        catch (RedisException)
        {
            logger.LogWarning("Não foi possível atualizar o cache de categorias.");
        }
        return Results.Ok(result);
    }
}
