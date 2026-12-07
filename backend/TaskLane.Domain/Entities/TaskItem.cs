namespace TaskLane.Domain;

public sealed record TaskItem(Guid Id, Guid OwnerId, string Title, string? Description, string Status, DateOnly DueDate);
