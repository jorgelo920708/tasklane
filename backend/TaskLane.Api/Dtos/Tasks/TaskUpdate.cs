using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace TaskLane.Api.Controllers;

public sealed record TaskUpdate([Required] string Title, string? Description, [Required] string Status, [property: JsonPropertyName("due_date")] DateOnly DueDate);
