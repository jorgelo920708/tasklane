using System.Text.Json.Serialization;

namespace TaskLane.Api.Controllers;

public sealed record TaskResponse(Guid Id, Guid UserId, string Title, string? Description, string Status, [property: JsonPropertyName("due_date")] DateOnly DueDate, bool IsOverdue);
