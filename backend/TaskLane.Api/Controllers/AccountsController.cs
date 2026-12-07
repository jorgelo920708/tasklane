using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskLane.Api.Authentication;
using TaskLane.Application;

namespace TaskLane.Api.Controllers;

public sealed record Registration([Required] string Name, [Required] string Email, [Required] string Password);
public sealed record Login([Required] string Email, [Required] string Password);
public sealed record AccountResponse(Guid Id, string Name, string Email);
public sealed record AuthenticationResponse(AccountResponse Account, string AccessToken, string TokenType, int ExpiresIn);

[ApiController, Route("api/accounts")]
public sealed class AccountsController(AccountService accountService, IAccountRepository repository, JwtTokenService tokens) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AuthenticationResponse>> Register(Registration request, CancellationToken cancellationToken)
    {
        var account = await accountService.RegisterAsync(request.Name, request.Email, request.Password, cancellationToken);
        return Created("/api/accounts/me", CreateResponse(account));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthenticationResponse>> Login(Login request, CancellationToken cancellationToken)
    {
        var account = await accountService.LoginAsync(request.Email, request.Password, cancellationToken);
        if (account is null) return Problem(statusCode: 401, title: "Email or password is incorrect");
        return CreateResponse(account);
    }

    [Authorize, HttpGet("me")]
    public async Task<ActionResult<AccountResponse>> Me(CancellationToken cancellationToken)
    {
        var account = await repository.FindByIdAsync(Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!), cancellationToken);
        return account is null ? Unauthorized() : new AccountResponse(account.Id, account.Name, account.Email);
    }

    // Bearer tokens are stateless. The client discards its token on logout.
    [Authorize, HttpPost("logout")]
    public IActionResult Logout() => NoContent();

    private AuthenticationResponse CreateResponse(Account account)
    {
        Response.Headers.CacheControl = "no-store";
        return new AuthenticationResponse(new AccountResponse(account.Id, account.Name, account.Email), tokens.Issue(account), "Bearer", JwtTokenService.LifetimeSeconds);
    }
}
