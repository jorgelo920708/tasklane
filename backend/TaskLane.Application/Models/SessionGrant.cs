namespace TaskLane.Application;

public sealed record SessionGrant(Account Account, AuthenticationSession Session, string RefreshToken);
