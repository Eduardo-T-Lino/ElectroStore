using System.Security.Claims;
using ElectroStore.Api.Features.Authentication;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Users;

public sealed record UserProfile(Guid Id, string Email, string Username, string Phone, Address Address, string Role)
{
    public static UserProfile From(StoreUser user) => new(user.Id, user.Email, user.Username, user.Phone, user.Address, user.Role);
}

internal static class AddressInput
{
    public static IResult? Validate(Address? address)
    {
        if (address is null) return Problems.Invalid("address", "Informe o endereço de entrega.");
        var fields = new (string Name, string? Value, int Limit)[]
        {
            ("city", address.City, 100), ("state", address.State, 100), ("country", address.Country, 100),
            ("street", address.Street, 160), ("number", address.Number, 24), ("neighborhood", address.Neighborhood, 100)
        };
        foreach (var field in fields)
            if (string.IsNullOrWhiteSpace(field.Value) || field.Value.Trim().Length > field.Limit)
                return Problems.Invalid(field.Name, "Preencha este campo com um valor válido.");
        if (AuthenticationEndpoints.Digits(address.PostalCode).Length != 8)
            return Problems.Invalid("postalCode", "Informe um CEP com 8 dígitos.");
        return address.Complement?.Length > 100 ? Problems.Invalid("complement", "Use até 100 caracteres.") : null;
    }

    public static Address Normalize(Address address) => new(
        AuthenticationEndpoints.Digits(address.PostalCode), address.City.Trim(), address.State.Trim(),
        address.Country.Trim(), address.Street.Trim(), address.Number.Trim(), address.Complement?.Trim(), address.Neighborhood.Trim());
}

public static class UserEndpoints
{
    public static void MapUsers(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/users/me").RequireAuthorization().WithTags("Conta");
        group.MapGet("", Get).Produces<UserProfile>();
        group.MapPut("/address", UpdateAddress).Produces<UserProfile>().ProducesValidationProblem().ProducesProblem(409);
    }

    private static async Task<IResult> Get(ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        var user = await db.Users.FindAsync([principal.UserId()], cancellation);
        return user is null ? Results.Unauthorized() : Results.Ok(UserProfile.From(user));
    }

    private static async Task<IResult> UpdateAddress(Address address, ClaimsPrincipal principal, StoreDb db, CancellationToken cancellation)
    {
        if (AddressInput.Validate(address) is { } error) return error;
        var user = await db.Users.FindAsync([principal.UserId()], cancellation);
        if (user is null) return Results.Unauthorized();
        user.Address = AddressInput.Normalize(address);
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateConcurrencyException) { return Problems.Conflict("A conta foi alterada. Atualize a sessão."); }
        return Results.Ok(UserProfile.From(user));
    }
}
