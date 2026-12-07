using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskLane.Application;

namespace TaskLane.Api.Controllers;

public sealed record Registration([Required] string Name, [Required] string Email, [Required] string Password);
public sealed record Login([Required] string Email, [Required] string Password);
public sealed record AccountResponse(Guid Id, string Name, string Email);
[ApiController, Route("api/accounts")]
public sealed class AccountsController(AccountService accountService, IAccountRepository repository) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AccountResponse>> Register(Registration request, CancellationToken cancellationToken)
    {
        var account = await accountService.RegisterAsync(request.Name, request.Email, request.Password, cancellationToken);
        await SignInAsync(account);
        return Created("/api/accounts/me", new AccountResponse(account.Id, account.Name, account.Email));
    }
    [HttpPost("login")]
    public async Task<ActionResult<AccountResponse>> Login(Login request, CancellationToken cancellationToken)
    {
        var account = await accountService.LoginAsync(request.Email, request.Password, cancellationToken);
        if (account is null) return Problem(statusCode: 401, title: "Email or password is incorrect");
        await SignInAsync(account);
        return new AccountResponse(account.Id, account.Name, account.Email);
    }
    [Authorize, HttpGet("me")]
    public async Task<ActionResult<AccountResponse>> Me(CancellationToken cancellationToken)
    {
        var account = await repository.FindByIdAsync(Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), cancellationToken);
        return account is null ? Unauthorized() : new AccountResponse(account.Id, account.Name, account.Email);
    }
    [Authorize, HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync();
        return NoContent();
    }
    private Task SignInAsync(Account account) => HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, account.Id.ToString()), new Claim(ClaimTypes.Name, account.Name)], CookieAuthenticationDefaults.AuthenticationScheme)));
}
