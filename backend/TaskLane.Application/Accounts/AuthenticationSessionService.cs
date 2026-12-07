using System.Security.Cryptography;
using System.Text;

namespace TaskLane.Application;

public sealed record AuthenticationSession(Guid Id, Guid UserId, DateTime ExpiresAt);
public sealed record SessionGrant(Account Account, AuthenticationSession Session, string RefreshToken);

public interface IAuthenticationSessionRepository
{
    Task CreateAsync(AuthenticationSession session, string tokenHash, CancellationToken cancellationToken);
    Task<AuthenticationSession?> RotateAsync(string tokenHash, string replacementHash, DateTime now, CancellationToken cancellationToken);
    Task<bool> IsActiveAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken);
    Task RevokeAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken);
    Task RevokeByTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken);
}

public interface ILoginAttemptRepository
{
    Task<bool> TryAcquireAsync(string emailHash, DateTime now, CancellationToken cancellationToken);
}

public sealed class LoginRateLimitException : Exception;

public sealed class AuthenticationSessionService(
    AccountService accounts,
    IAuthenticationSessionRepository sessions,
    ILoginAttemptRepository loginAttempts,
    TimeProvider clock)
{
    public async Task<SessionGrant> RegisterAsync(string name, string email, string password, string? previousToken, CancellationToken cancellationToken)
    {
        var account = await accounts.RegisterAsync(name, email, password, cancellationToken);
        return await StartAsync(account, previousToken, cancellationToken);
    }

    public async Task<SessionGrant?> LoginAsync(string email, string password, string? previousToken, CancellationToken cancellationToken)
    {
        var normalized = AccountService.NormalizeEmail(email);
        if (!await loginAttempts.TryAcquireAsync(Hash(normalized), clock.GetUtcNow().UtcDateTime, cancellationToken))
            throw new LoginRateLimitException();
        var account = await accounts.LoginAsync(normalized, password, cancellationToken);
        return account is null ? null : await StartAsync(account, previousToken, cancellationToken);
    }

    private async Task<SessionGrant> StartAsync(Account account, string? previousToken, CancellationToken cancellationToken)
    {
        await RevokeByTokenAsync(previousToken, cancellationToken);
        var session = new AuthenticationSession(Guid.NewGuid(), account.Id, clock.GetUtcNow().UtcDateTime.AddDays(7));
        var refreshToken = CreateToken();
        await sessions.CreateAsync(session, Hash(refreshToken), cancellationToken);
        return new SessionGrant(account, session, refreshToken);
    }

    public async Task<SessionGrant?> RefreshAsync(string? refreshToken, CancellationToken cancellationToken)
    {
        if (!IsToken(refreshToken)) return null;
        var replacement = CreateToken();
        var session = await sessions.RotateAsync(Hash(refreshToken!), Hash(replacement), clock.GetUtcNow().UtcDateTime, cancellationToken);
        if (session is null) return null;
        var account = await accounts.GetAsync(session.UserId, cancellationToken);
        return account is null ? null : new SessionGrant(account, session, replacement);
    }

    public Task<bool> IsActiveAsync(Guid sessionId, Guid userId, CancellationToken cancellationToken) =>
        sessions.IsActiveAsync(sessionId, userId, clock.GetUtcNow().UtcDateTime, cancellationToken);

    public Task RevokeAsync(Guid sessionId, Guid userId, CancellationToken cancellationToken) =>
        sessions.RevokeAsync(sessionId, userId, clock.GetUtcNow().UtcDateTime, cancellationToken);

    public Task RevokeByTokenAsync(string? refreshToken, CancellationToken cancellationToken) =>
        IsToken(refreshToken) ? sessions.RevokeByTokenAsync(Hash(refreshToken!), clock.GetUtcNow().UtcDateTime, cancellationToken) : Task.CompletedTask;

    private static string CreateToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    private static bool IsToken(string? token) => token is { Length: 64 } && token.All(Uri.IsHexDigit);

    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
