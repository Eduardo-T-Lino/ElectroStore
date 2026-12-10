using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using ElectroStore.Api.Features.Authentication;
using ElectroStore.Api.Features.Cart;
using ElectroStore.Api.Features.Orders;
using ElectroStore.Api.Features.Products;
using ElectroStore.Api.Features.Users;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Xunit;

namespace ElectroStore.IntegrationTests;

public sealed class StoreFlowTests : IAsyncLifetime
{
    private readonly string _connection = $"Data Source=electrostore-{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private SqliteConnection _anchor = null!;
    private WebApplicationFactory<Program> _factory = null!;

    public async Task InitializeAsync()
    {
        _anchor = new SqliteConnection(_connection);
        await _anchor.OpenAsync();
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("Database:Provider", "SQLite");
            builder.UseSetting("ConnectionStrings:Store", _connection);
            builder.UseSetting("Seed:Demo", "true");
        });
    }

    public async Task DisposeAsync()
    {
        await _factory.DisposeAsync();
        SqliteConnection.ClearPool(_anchor);
        await _anchor.DisposeAsync();
    }

    [Fact]
    public async Task CatalogSupportsFiltersAndProvidesAllProductAngles()
    {
        using var client = _factory.CreateClient();
        var offers = await client.GetFromJsonAsync<ProductPage>("/api/v1/products?offers=true&sort=price-asc&pageSize=3");
        Assert.NotNull(offers);
        Assert.Equal(3, offers.Items.Length);
        Assert.True(offers.Items.Zip(offers.Items.Skip(1)).All(pair => pair.First.Price <= pair.Second.Price));
        Assert.All(offers.Items, product => Assert.True(product.CompareAtPrice > product.Price));
        var headset = await client.GetFromJsonAsync<ProductResponse>("/api/v1/products/headset-volt-h7");
        Assert.NotNull(headset);
        Assert.Equal(3, headset.Images.Length);
        Assert.All(headset.Images, image => Assert.StartsWith("/media/", image));
        var photo = await client.GetAsync(headset.Images[0]);
        Assert.Equal("image/webp", photo.Content.Headers.ContentType?.MediaType);
        var contract = await client.GetStringAsync("/openapi/v1.json");
        Assert.Contains("\"Bearer\"", contract);
    }

    [Fact]
    public async Task CheckoutUpdatesStockAndPreservesOrderOnReplay()
    {
        using var client = _factory.CreateClient();
        var origin = await client.GetFromJsonAsync<ProductResponse>("/api/v1/products/headset-volt-h7");
        Assert.NotNull(origin);
        await Register(client, "cliente");
        var denied = await client.GetAsync($"/api/v1/admin/inventory/{origin.Id}");
        Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
        var cart = await client.PutAsJsonAsync($"/api/v1/cart/items/{origin.Id}", new { quantity = 2 });
        Assert.Equal(HttpStatusCode.OK, cart.StatusCode);
        var quote = await client.PostAsJsonAsync("/api/v1/orders/quote", new { couponCode = "VOLTS10" });
        quote.EnsureSuccessStatusCode();
        var totals = (await quote.Content.ReadFromJsonAsync<CheckoutTotals>())!;
        var checkout = new OrderEndpoints.CheckoutInput(Guid.NewGuid(), "pix", "VOLTS10", totals.Total);
        var changed = await client.PostAsJsonAsync("/api/v1/orders", checkout with { ExpectedTotal = 1m });
        Assert.Equal(HttpStatusCode.Conflict, changed.StatusCode);
        var first = await client.PostAsJsonAsync("/api/v1/orders", checkout);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var order = (await first.Content.ReadFromJsonAsync<OrderResponse>())!;
        var repeat = await client.PostAsJsonAsync("/api/v1/orders", checkout);
        Assert.Equal(HttpStatusCode.Created, repeat.StatusCode);
        Assert.Equal(order.Id, (await repeat.Content.ReadFromJsonAsync<OrderResponse>())!.Id);
        Assert.Equal(2, Assert.Single(order.Lines).Quantity);
        Assert.Equal(totals.Total, order.Total);
        Assert.True(order.Payment.Simulated);
        var updated = (await client.GetFromJsonAsync<ProductResponse>("/api/v1/products/headset-volt-h7"))!;
        Assert.Equal(origin.Stock - 2, updated.Stock);
        Assert.Empty((await client.GetFromJsonAsync<CartResponse>("/api/v1/cart"))!.Items);

        using var other = _factory.CreateClient();
        await Register(other, "outro");
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/v1/orders/{order.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/v1/orders/{order.Id}/payment")).StatusCode);
    }

    [Fact]
    public async Task BrowserMutationsRequireClientHeaderAndLogoutRevokesSession()
    {
        using var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Store-Client", "web");
        var response = await client.PostAsJsonAsync("/api/v1/auth/register", Input("navegador"));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Null((await response.Content.ReadFromJsonAsync<SessionResponse>())!.AccessToken);
        Assert.Contains("httponly", Assert.Single(response.Headers.GetValues("Set-Cookie")), StringComparison.OrdinalIgnoreCase);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/v1/users/me")).StatusCode);
        client.DefaultRequestHeaders.Remove("X-Store-Client");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsync("/api/v1/auth/logout", null)).StatusCode);
        client.DefaultRequestHeaders.Add("X-Store-Client", "web");
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/v1/auth/logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/users/me")).StatusCode);
    }

    private static AuthenticationEndpoints.RegisterRequest Input(string username) =>
        new(username + "@example.test", username, "11987654321", "TesteSenha#42",
            new Address("01001-000", "São Paulo", "SP", "Brasil", "Praça da Sé", "42", null, "Sé"));

    private static async Task Register(HttpClient client, string username)
    {
        var registered = await client.PostAsJsonAsync("/api/v1/auth/register", Input(username));
        registered.EnsureSuccessStatusCode();
        var token = (await registered.Content.ReadFromJsonAsync<SessionResponse>())!.AccessToken;
        Assert.False(string.IsNullOrWhiteSpace(token));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
    }
}
