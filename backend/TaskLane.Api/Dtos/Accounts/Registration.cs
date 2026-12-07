using System.ComponentModel.DataAnnotations;

namespace TaskLane.Api.Controllers;

public sealed record Registration([Required, StringLength(100)] string Name, [Required, StringLength(254)] string Email, [Required, StringLength(128, MinimumLength = 12)] string Password);
