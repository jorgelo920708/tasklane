using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TaskLane.Api.Authentication;
using TaskLane.Application;

namespace TaskLane.Api.Controllers;

public sealed record Registration([Required, StringLength(100)] string Name, [Required, StringLength(254)] string Email, [Required, StringLength(128, MinimumLength = 12)] string Password);
public sealed record Login([Required, StringLength(254)] string Email, [Required, StringLength(128)] string Password);
public sealed record AccountResponse(Guid Id, string Name, string Email);
public sealed record AuthenticationResponse(AccountResponse Account, string AccessToken, string TokenType, int ExpiresIn);

[ApiController, Route("api/accounts")]
public sealed class AccountsController(AccountService accounts, AuthenticationSessionService sessions, JwtTokenService tokens, IConfiguration configuration) : ControllerBase
{
    private const string RefreshCookie = "tasklane_refresh";
    private string? CurrentRefreshToken => Request.Cookies[RefreshCookie];

    [HttpPost("register"), EnableRateLimiting("credentials")]
    public async Task<ActionResult<AuthenticationResponse>> Register(Registration request, CancellationToken cancellationToken)
    {
        var grant = await sessions.RegisterAsync(request.Name, request.Email, request.Password, CurrentRefreshToken, cancellationToken);
        return Created("/api/accounts/me", CreateResponse(grant));
    }

    [HttpPost("login"), EnableRateLimiting("credentials")]
    public async Task<ActionResult<AuthenticationResponse>> Login(Login request, CancellationToken cancellationToken)
    {
        var grant = await sessions.LoginAsync(request.Email, request.Password, CurrentRefreshToken, cancellationToken);
        if (grant is null) return Problem(statusCode: 401, title: "Email or password is incorrect");
        return CreateResponse(grant);
    }

    [HttpPost("refresh"), EnableRateLimiting("refresh")]
    public async Task<ActionResult<AuthenticationResponse>> Refresh(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store";
        var grant = await sessions.RefreshAsync(CurrentRefreshToken, cancellationToken);
        if (grant is null)
        {
            Response.Cookies.Delete(RefreshCookie, CookieSettings());
            return Problem(statusCode: 401, title: "Session expired or invalid");
        }
        return CreateResponse(grant);
    }

    [Authorize, HttpGet("me")]
    public async Task<ActionResult<AccountResponse>> Me(CancellationToken cancellationToken)
    {
        var account = await accounts.GetAsync(Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!), cancellationToken);
        return account is null ? Unauthorized() : new AccountResponse(account.Id, account.Name, account.Email);
    }

    // A refresh cookie can end the session even if the access token has expired.
    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated == true &&
            Guid.TryParse(User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId) &&
            Guid.TryParse(User.FindFirstValue("sid"), out var sessionId))
            await sessions.RevokeAsync(sessionId, userId, cancellationToken);
        await sessions.RevokeByTokenAsync(CurrentRefreshToken, cancellationToken);
        Response.Cookies.Delete(RefreshCookie, CookieSettings());
        Response.Headers.CacheControl = "no-store";
        return NoContent();
    }

    private AuthenticationResponse CreateResponse(SessionGrant grant)
    {
        Response.Headers.CacheControl = "no-store";
        var cookie = CookieSettings();
        cookie.Expires = new DateTimeOffset(grant.Session.ExpiresAt);
        Response.Cookies.Append(RefreshCookie, grant.RefreshToken, cookie);
        var access = tokens.Issue(grant.Session);
        var account = grant.Account;
        return new AuthenticationResponse(new AccountResponse(account.Id, account.Name, account.Email), access.Token, "Bearer", access.ExpiresIn);
    }

    private CookieOptions CookieSettings() => new()
    {
        HttpOnly = true,
        Secure = !configuration.GetValue<bool>("Authentication:AllowInsecureRefreshCookie"),
        SameSite = SameSiteMode.Strict,
        Path = "/api/accounts",
        IsEssential = true
    };
}
