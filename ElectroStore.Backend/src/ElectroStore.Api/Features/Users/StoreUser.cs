namespace ElectroStore.Api.Features.Users;

public sealed record Address(
    string PostalCode, string City, string State, string Country,
    string Street, string Number, string? Complement, string Neighborhood);

public sealed class StoreUser
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Email { get; set; }
    public required string Username { get; set; }
    public required string NormalizedUsername { get; set; }
    public required string Phone { get; set; }
    public required Address Address { get; set; }
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Customer";
    public Guid SessionVersion { get; set; } = Guid.NewGuid();
}
