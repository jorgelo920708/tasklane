namespace TaskLane.Api.Authentication;

public sealed record AccessGrant(string Token, int ExpiresIn);
