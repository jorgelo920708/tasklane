namespace TaskLane.Application;

public interface IAuthenticationSessionRepository
{
    Task CreateAsync(AuthenticationSession session, string tokenHash, CancellationToken cancellationToken);
    Task<AuthenticationSession?> RotateAsync(string tokenHash, string replacementHash, DateTime now, CancellationToken cancellationToken);
    Task<bool> IsActiveAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken);
    Task RevokeAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken);
    Task RevokeByTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken);
}
