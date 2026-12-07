using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskLane.Application;
using TaskLane.Domain;

namespace TaskLane.Api.Controllers;

public sealed record TaskWrite([Required] string Title, string? Description, [property: JsonPropertyName("due_date")] DateOnly DueDate);
public sealed record TaskUpdate([Required] string Title, string? Description, [Required] string Status, [property: JsonPropertyName("due_date")] DateOnly DueDate);
public sealed record TaskResponse(Guid Id, Guid UserId, string Title, string? Description, string Status, [property: JsonPropertyName("due_date")] DateOnly DueDate, bool IsOverdue);
[ApiController, Authorize, Route("api/tasks")]
public sealed class TasksController(TaskService taskService) : ControllerBase
{
    private Guid OwnerId => Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
    private static TaskResponse Map(TaskItem item) => new(item.Id, item.OwnerId, item.Title, item.Description, item.Status, item.DueDate, TaskRules.IsOverdue(item.DueDate, item.Status, DateOnly.FromDateTime(DateTime.UtcNow)));
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskResponse>>> List([FromQuery] string? search, [FromQuery] string? status, CancellationToken cancellationToken) => Ok((await taskService.ListAsync(OwnerId, search, status, cancellationToken)).Select(Map));
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var item = await taskService.GetAsync(OwnerId, id, cancellationToken);
        return item is null ? NotFound() : Map(item);
    }
    [HttpPost]
    public async Task<ActionResult<TaskResponse>> Create(TaskWrite request, CancellationToken cancellationToken)
    {
        var item = await taskService.CreateAsync(OwnerId, request.Title, request.Description, request.DueDate, cancellationToken);
        return Created($"/api/tasks/{item.Id}", Map(item));
    }
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> Update(Guid id, TaskUpdate request, CancellationToken cancellationToken)
    {
        var item = await taskService.UpdateAsync(OwnerId, id, request.Title, request.Description, request.Status, request.DueDate, cancellationToken);
        return item is null ? NotFound() : Map(item);
    }
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken) => await taskService.DeleteAsync(OwnerId, id, cancellationToken) ? NoContent() : NotFound();
}
