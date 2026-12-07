using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace TaskLane.Api.Controllers;

public sealed record TaskWrite([Required] string Title, string? Description, [property: JsonPropertyName("due_date")] DateOnly DueDate);
