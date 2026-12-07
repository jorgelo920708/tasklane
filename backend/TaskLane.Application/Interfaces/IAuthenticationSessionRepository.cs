namespace TaskLane.Application;

public interface IAuthenticationSessionRepository
{
    Task CreateSessionAsync(AuthenticationSession session, string tokenHash, CancellationToken cancellationToken);
    Task<AuthenticationSession?> RotateRefreshTokenAsync(string tokenHash, string replacementHash, DateTime now, CancellationToken cancellationToken);
    Task<bool> IsSessionActiveAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken);
    Task RevokeSessionAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken);
    Task RevokeSessionByRefreshTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken);
}
