using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using ElectroStore.Api.Features.Users;
using Microsoft.IdentityModel.Tokens;

namespace ElectroStore.Api.Features.Authentication;

public sealed record AuthSettings(string Issuer, string Audience, string Key, int Minutes);
public sealed record SessionResponse(UserProfile User, string? AccessToken, DateTimeOffset ExpiresAt);

public sealed class SessionTokens(AuthSettings settings, SymmetricSecurityKey key, TimeProvider clock, IHostEnvironment env)
{
    public const string Cookie = "electrostore_session";

    public SessionResponse Issue(HttpContext context, StoreUser user)
    {
        var now = clock.GetUtcNow();
        var expires = now.AddMinutes(settings.Minutes);
        var claims = new Claim[] { new("sub", user.Id.ToString()), new("role", user.Role), new("ver", user.SessionVersion.ToString()) };
        var jwt = new JwtSecurityToken(settings.Issuer, settings.Audience, claims, now.UtcDateTime,
            expires.UtcDateTime, new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        var token = new JwtSecurityTokenHandler().WriteToken(jwt);
        if (context.Request.Headers["X-Store-Client"] != "web")
            return new(UserProfile.From(user), token, expires);

        var options = CookieSettings();
        options.Expires = expires;
        context.Response.Cookies.Append(Cookie, token, options);
        return new(UserProfile.From(user), null, expires);
    }

    public void Clear(HttpContext context) => context.Response.Cookies.Delete(Cookie, CookieSettings());

    private CookieOptions CookieSettings() =>
        new() { HttpOnly = true, Secure = !env.IsDevelopment(), SameSite = SameSiteMode.Lax, Path = "/api" };
}
