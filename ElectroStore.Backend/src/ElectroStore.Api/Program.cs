using System.Text;
using System.Threading.RateLimiting;
using ElectroStore.Api.Features.Authentication;
using ElectroStore.Api.Features.Cart;
using ElectroStore.Api.Features.Categories;
using ElectroStore.Api.Features.Discounts;
using ElectroStore.Api.Features.Inventory;
using ElectroStore.Api.Features.Orders;
using ElectroStore.Api.Features.Payments;
using ElectroStore.Api.Features.Products;
using ElectroStore.Api.Features.Users;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;
var connection = config.GetConnectionString("Store") ?? throw new InvalidOperationException("Configure ConnectionStrings:Store.");
var auth = config.GetSection("Auth").Get<AuthSettings>() ?? throw new InvalidOperationException("Configure Auth.");
if (string.IsNullOrEmpty(auth.Key) || Encoding.UTF8.GetByteCount(auth.Key) < 32 || (!builder.Environment.IsDevelopment() && auth.Key.StartsWith("electrostore-development-", StringComparison.Ordinal)))
    throw new InvalidOperationException("Auth:Key requires an independent key with at least 32 bytes.");
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(auth.Key));
var local = builder.Environment.IsDevelopment();
var provider = config["Database:Provider"];
if (provider is not ("SQLite" or "PostgreSQL"))
    throw new InvalidOperationException("Database:Provider must be SQLite or PostgreSQL.");

builder.Services.AddDbContext<StoreDb>(options =>
{
    if (provider == "SQLite") options.UseSqlite(connection);
    else options.UseNpgsql(connection);
});
if (config.GetConnectionString("Redis") is { Length: > 0 } redis)
    builder.Services.AddStackExchangeRedisCache(options =>
    {
        options.Configuration = redis;
        options.InstanceName = "electrostore:";
    });
else
    builder.Services.AddDistributedMemoryCache();

builder.Services.AddSingleton(auth);
builder.Services.AddSingleton(signingKey);
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<SessionTokens>();
builder.Services.AddScoped<IPasswordHasher<StoreUser>, PasswordHasher<StoreUser>>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true, IssuerSigningKey = signingKey, ValidateIssuer = true, ValidIssuer = auth.Issuer,
        ValidateAudience = true, ValidAudience = auth.Audience, ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30), RoleClaimType = "role"
    };
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            if (!context.Request.Headers.ContainsKey("Authorization"))
                context.Token = context.Request.Cookies[SessionTokens.Cookie];
            return Task.CompletedTask;
        },
        OnTokenValidated = async context =>
        {
            var cancellation = context.HttpContext.RequestAborted;
            var db = context.HttpContext.RequestServices.GetRequiredService<StoreDb>();
            if (!Guid.TryParse(context.Principal?.FindFirst("sub")?.Value, out var id) ||
                !Guid.TryParse(context.Principal?.FindFirst("ver")?.Value, out var version) ||
                !await db.Users.AnyAsync(x => x.Id == id && x.SessionVersion == version, cancellation))
                context.Fail("Sessão expirada.");
        }
    };
});
builder.Services.AddAuthorization(options => options.AddPolicy("Admin", policy => policy.RequireRole("Admin")));
builder.Services.AddCors(options => options.AddPolicy("Web", policy =>
{
    var origins = config.GetSection("Web:Origins").Get<string[]>() ?? [];
    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials();
}));
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("Auth", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 12, Window = TimeSpan.FromMinutes(1) }));
});
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi(options => options.AddDocumentTransformer<OpenApiContract>());
builder.Services.AddHealthChecks().AddCheck<StoreHealth>("database");

var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors("Web");
app.UseStaticFiles();
app.UseRateLimiter();
app.Use(async (context, next) =>
{
    var method = context.Request.Method;
    if (context.Request.Path.StartsWithSegments("/api") &&
        !HttpMethods.IsGet(method) && !HttpMethods.IsHead(method) && !HttpMethods.IsOptions(method) &&
        context.Request.Cookies.ContainsKey(SessionTokens.Cookie) &&
        context.Request.Headers["X-Store-Client"] != "web" &&
        !context.Request.Headers.ContainsKey("Authorization"))
    {
        await Results.Problem(statusCode: 403, detail: "Cabeçalho web obrigatório nesta operação.").ExecuteAsync(context);
        return;
    }
    await next(context);
});
app.UseAuthentication();
app.UseAuthorization();
app.MapHealthChecks("/health");
app.MapOpenApi();
app.UseSwaggerUI(options =>
{
    options.RoutePrefix = "docs";
    options.SwaggerEndpoint("/openapi/v1.json", "ElectroStore v1");
    options.DocumentTitle = "ElectroStore API";
});
app.MapGet("/", () => Results.Redirect("/docs")).ExcludeFromDescription();
var api = app.MapGroup("/api/v1");
api.MapAuthentication();
api.MapCategories();
api.MapProducts();
api.MapCart();
api.MapOrders();
api.MapPayments();
api.MapInventory();
api.MapDiscounts();
api.MapUsers();
await StoreInitialization.InitializeAsync(app.Services, config, local);
app.Run();

public partial class Program { }
