using System.ComponentModel.DataAnnotations;

namespace TaskLane.Api.Controllers;

public sealed record Login([Required, StringLength(254)] string Email, [Required, StringLength(128)] string Password);
