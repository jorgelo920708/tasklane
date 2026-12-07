namespace TaskLane.Application;

public sealed record Account(Guid Id, string Name, string Email, string PasswordHash);
