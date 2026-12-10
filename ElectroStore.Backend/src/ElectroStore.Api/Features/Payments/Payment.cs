namespace ElectroStore.Api.Features.Payments;

public sealed record Payment(Guid Reference, string Method, string Status, bool Simulated)
{
    public static bool Accepts(string? method) => method is "pix" or "card";

    public static Payment Simulate(string method) =>
        new(Guid.NewGuid(), method, "approved", true);
}
