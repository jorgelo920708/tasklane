namespace TaskLane.Application;

public sealed record AuthenticationSession(Guid Id, Guid UserId, DateTime ExpiresAt);
