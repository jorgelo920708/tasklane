using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TaskLane.Api.Authentication;
using TaskLane.Application;

namespace TaskLane.Api.Controllers;

[ApiController, Route("api/accounts")]
public sealed class AccountsController(AccountService accounts, AuthenticationSessionService sessions, JwtTokenService tokens, IConfiguration configuration) : ControllerBase
{
    private const string RefreshCookie = "tasklane_refresh";
    private string? CurrentRefreshToken => Request.Cookies[RefreshCookie];

    [HttpPost("register"), EnableRateLimiting("credentials")]
    public async Task<ActionResult<AuthenticationResponse>> RegisterAccountAsync(Registration request, CancellationToken cancellationToken)
    {
        var grant = await sessions.RegisterAndStartSessionAsync(request.Name, request.Email, request.Password, CurrentRefreshToken, cancellationToken);
        return Created("/api/accounts/me", CreateAuthenticationResponse(grant));
    }

    [HttpPost("login"), EnableRateLimiting("credentials")]
    public async Task<ActionResult<AuthenticationResponse>> LoginAccountAsync(Login request, CancellationToken cancellationToken)
    {
        var grant = await sessions.AuthenticateAndStartSessionAsync(request.Email, request.Password, CurrentRefreshToken, cancellationToken);
        if (grant is null) return Problem(statusCode: 401, title: "Email or password is incorrect");
        return CreateAuthenticationResponse(grant);
    }

    [HttpPost("restore"), EnableRateLimiting("refresh")]
    [ProducesResponseType(typeof(AuthenticationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult<AuthenticationResponse>> RestoreSessionAsync(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        var grant = await sessions.RefreshSessionAsync(CurrentRefreshToken, cancellationToken);
        if (grant is not null) return CreateAuthenticationResponse(grant);
        Response.Cookies.Delete(RefreshCookie, GetRefreshCookieOptions());
        return NoContent();
    }

    [HttpPost("refresh"), EnableRateLimiting("refresh")]
    public async Task<ActionResult<AuthenticationResponse>> RefreshSessionAsync(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        var grant = await sessions.RefreshSessionAsync(CurrentRefreshToken, cancellationToken);
        if (grant is null)
        {
            Response.Cookies.Delete(RefreshCookie, GetRefreshCookieOptions());
            return Problem(statusCode: 401, title: "Session expired or invalid");
        }
        return CreateAuthenticationResponse(grant);
    }

    [Authorize, HttpGet("me")]
    public async Task<ActionResult<AccountResponse>> GetCurrentAccountAsync(CancellationToken cancellationToken)
    {
        var account = await accounts.GetAccountByIdAsync(Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!), cancellationToken);
        return account is null ? Unauthorized() : new AccountResponse(account.Id, account.Name, account.Email);
    }

    // A refresh cookie can end the session even if the access token has expired.
    [HttpPost("logout")]
    public async Task<IActionResult> LogoutAccountAsync(CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated == true &&
            Guid.TryParse(User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId) &&
            Guid.TryParse(User.FindFirstValue("sid"), out var sessionId))
            await sessions.RevokeSessionAsync(sessionId, userId, cancellationToken);
        await sessions.RevokeSessionByRefreshTokenAsync(CurrentRefreshToken, cancellationToken);
        Response.Cookies.Delete(RefreshCookie, GetRefreshCookieOptions());
        Response.Headers.CacheControl = "no-store";
        return NoContent();
    }

    private AuthenticationResponse CreateAuthenticationResponse(SessionGrant grant)
    {
        Response.Headers.CacheControl = "no-store";
        var cookie = GetRefreshCookieOptions();
        cookie.Expires = new DateTimeOffset(grant.Session.ExpiresAt);
        Response.Cookies.Append(RefreshCookie, grant.RefreshToken, cookie);
        var access = tokens.IssueAccessToken(grant.Session);
        var account = grant.Account;
        return new AuthenticationResponse(new AccountResponse(account.Id, account.Name, account.Email), access.Token, "Bearer", access.ExpiresIn);
    }

    private CookieOptions GetRefreshCookieOptions() => new()
    {
        HttpOnly = true,
        Secure = !configuration.GetValue<bool>("Authentication:AllowInsecureRefreshCookie"),
        SameSite = SameSiteMode.Strict,
        Path = "/api/accounts",
        IsEssential = true
    };
}
