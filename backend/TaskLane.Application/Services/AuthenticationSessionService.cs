using System.Security.Cryptography;
using System.Text;

namespace TaskLane.Application;

public sealed class AuthenticationSessionService(
    AccountService accounts,
    IAuthenticationSessionRepository sessions,
    ILoginAttemptRepository loginAttempts,
    TimeProvider clock)
{
    public async Task<SessionGrant> RegisterAndStartSessionAsync(string name, string email, string password, string? previousToken, CancellationToken cancellationToken)
    {
        var account = await accounts.RegisterAccountAsync(name, email, password, cancellationToken);
        return await StartSessionAsync(account, previousToken, cancellationToken);
    }

    public async Task<SessionGrant?> AuthenticateAndStartSessionAsync(string email, string password, string? previousToken, CancellationToken cancellationToken)
    {
        var normalized = AccountService.NormalizeEmail(email);
        if (!await loginAttempts.TryRecordLoginAttemptAsync(ComputeSha256Hash(normalized), clock.GetUtcNow().UtcDateTime, cancellationToken))
            throw new LoginRateLimitException();
        var account = await accounts.AuthenticateAccountAsync(normalized, password, cancellationToken);
        return account is null ? null : await StartSessionAsync(account, previousToken, cancellationToken);
    }

    private async Task<SessionGrant> StartSessionAsync(Account account, string? previousToken, CancellationToken cancellationToken)
    {
        await RevokeSessionByRefreshTokenAsync(previousToken, cancellationToken);
        var session = new AuthenticationSession(Guid.NewGuid(), account.Id, clock.GetUtcNow().UtcDateTime.AddDays(7));
        var refreshToken = GenerateRefreshToken();
        await sessions.CreateSessionAsync(session, ComputeSha256Hash(refreshToken), cancellationToken);
        return new SessionGrant(account, session, refreshToken);
    }

    public async Task<SessionGrant?> RefreshSessionAsync(string? refreshToken, CancellationToken cancellationToken)
    {
        if (!IsRefreshTokenFormatValid(refreshToken)) return null;
        var replacement = GenerateRefreshToken();
        var session = await sessions.RotateRefreshTokenAsync(ComputeSha256Hash(refreshToken!), ComputeSha256Hash(replacement), clock.GetUtcNow().UtcDateTime, cancellationToken);
        if (session is null) return null;
        var account = await accounts.GetAccountByIdAsync(session.UserId, cancellationToken);
        return account is null ? null : new SessionGrant(account, session, replacement);
    }

    public Task<bool> IsSessionActiveAsync(Guid sessionId, Guid userId, CancellationToken cancellationToken) =>
        sessions.IsSessionActiveAsync(sessionId, userId, clock.GetUtcNow().UtcDateTime, cancellationToken);

    public Task RevokeSessionAsync(Guid sessionId, Guid userId, CancellationToken cancellationToken) =>
        sessions.RevokeSessionAsync(sessionId, userId, clock.GetUtcNow().UtcDateTime, cancellationToken);

    public Task RevokeSessionByRefreshTokenAsync(string? refreshToken, CancellationToken cancellationToken) =>
        IsRefreshTokenFormatValid(refreshToken) ? sessions.RevokeSessionByRefreshTokenAsync(ComputeSha256Hash(refreshToken!), clock.GetUtcNow().UtcDateTime, cancellationToken) : Task.CompletedTask;

    private static string GenerateRefreshToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    private static bool IsRefreshTokenFormatValid(string? token) => token is { Length: 64 } && token.All(Uri.IsHexDigit);

    private static string ComputeSha256Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
