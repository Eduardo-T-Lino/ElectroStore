using System.Net.Mail;
using System.Security.Claims;
using System.Text.RegularExpressions;
using ElectroStore.Api.Features.Users;
using ElectroStore.Api.Infrastructure;
using ElectroStore.Api.Shared;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ElectroStore.Api.Features.Authentication;

public static partial class AuthenticationEndpoints
{
    public sealed record RegisterRequest(string Email, string Username, string Phone, string Password, Address Address);
    public sealed record LoginRequest(string Email, string Password);

    public static void MapAuthentication(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/auth").WithTags("Autenticação");
        group.MapPost("/register", Register).RequireRateLimiting("Auth").Produces<SessionResponse>(201).ProducesValidationProblem().ProducesProblem(409);
        group.MapPost("/login", Login).RequireRateLimiting("Auth").Produces<SessionResponse>().ProducesProblem(401).ProducesValidationProblem();
        group.MapPost("/logout", Logout).Produces(204);
    }

    private static async Task<IResult> Register(RegisterRequest request, StoreDb db, IPasswordHasher<StoreUser> hasher,
        SessionTokens tokens, HttpContext context, CancellationToken cancellation)
    {
        var email = request.Email?.Trim().ToLowerInvariant() ?? "";
        if (email.Length > 254 || !MailAddress.TryCreate(email, out var mail) || mail.Address != email)
            return Problems.Invalid("email", "Informe um e-mail válido.");
        var username = request.Username?.Trim() ?? "";
        if (!UsernamePattern().IsMatch(username))
            return Problems.Invalid("username", "Use de 3 a 30 letras, números ou os símbolos . _ -.");
        var phone = Digits(request.Phone);
        if (phone.Length is < 10 or > 15)
            return Problems.Invalid("phone", "Informe um telefone com DDD.");
        if (request.Password is not { Length: >= 10 and <= 128 })
            return Problems.Invalid("password", "A senha deve conter de 10 a 128 caracteres.");
        if (AddressInput.Validate(request.Address) is { } error)
            return error;

        var user = new StoreUser
        {
            Email = email, Username = username, NormalizedUsername = username.ToUpperInvariant(),
            Phone = phone, Address = AddressInput.Normalize(request.Address)
        };
        user.PasswordHash = hasher.HashPassword(user, request.Password);
        db.Users.Add(user);
        try { await db.SaveChangesAsync(cancellation); }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return Problems.Conflict("Este e-mail ou nome de usuário já está cadastrado.");
        }
        return Results.Json(tokens.Issue(context, user), statusCode: 201);
    }

    private static async Task<IResult> Login(LoginRequest request, StoreDb db, IPasswordHasher<StoreUser> hasher,
        SessionTokens tokens, HttpContext context, CancellationToken cancellation)
    {
        if (request.Email is not { Length: > 0 and <= 254 } || request.Password is not { Length: > 0 and <= 128 })
            return Problems.Invalid("credentials", "Informe seu e-mail e sua senha.");
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.SingleOrDefaultAsync(x => x.Email == email, cancellation);
        if (user is null || hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
            return Results.Problem(statusCode: 401, detail: "E-mail ou senha incorretos.");
        return Results.Ok(tokens.Issue(context, user));
    }

    private static async Task<IResult> Logout(ClaimsPrincipal principal, StoreDb db, SessionTokens tokens,
        HttpContext context, CancellationToken cancellation)
    {
        if (principal.Identity?.IsAuthenticated == true)
        {
            var id = principal.UserId();
            var version = Guid.Parse(principal.FindFirstValue("ver")!);
            await db.Users.Where(x => x.Id == id && x.SessionVersion == version)
                .ExecuteUpdateAsync(update => update.SetProperty(x => x.SessionVersion, Guid.NewGuid()), cancellation);
        }
        tokens.Clear(context);
        return Results.NoContent();
    }

    internal static string Digits(string? input) => new((input ?? "").Where(char.IsAsciiDigit).ToArray());

    [GeneratedRegex(@"^[\p{L}\p{N}._-]{3,30}$", RegexOptions.CultureInvariant)]
    private static partial Regex UsernamePattern();
}
