using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskLane.Application;
using TaskLane.Domain;

namespace TaskLane.Api.Controllers;

[ApiController, Authorize, Route("api/tasks")]
public sealed class TasksController(TaskService taskService) : ControllerBase
{
    private Guid OwnerId => Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
    private static TaskResponse MapTaskResponse(TaskItem item) => new(item.Id, item.OwnerId, item.Title, item.Description, item.Status, item.DueDate, TaskRules.IsOverdue(item.DueDate, item.Status, DateOnly.FromDateTime(DateTime.UtcNow)));
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskResponse>>> GetTaskListAsync([FromQuery] string? search, [FromQuery] string? status, CancellationToken cancellationToken) => Ok((await taskService.GetTaskListAsync(OwnerId, search, status, cancellationToken)).Select(MapTaskResponse));
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> GetTaskByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        var item = await taskService.GetTaskByIdAsync(OwnerId, id, cancellationToken);
        return item is null ? NotFound() : MapTaskResponse(item);
    }
    [HttpPost]
    public async Task<ActionResult<TaskResponse>> CreateTaskAsync(TaskWrite request, CancellationToken cancellationToken)
    {
        var item = await taskService.CreateTaskAsync(OwnerId, request.Title, request.Description, request.DueDate, cancellationToken);
        return Created($"/api/tasks/{item.Id}", MapTaskResponse(item));
    }
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> UpdateTaskAsync(Guid id, TaskUpdate request, CancellationToken cancellationToken)
    {
        var item = await taskService.UpdateTaskAsync(OwnerId, id, request.Title, request.Description, request.Status, request.DueDate, cancellationToken);
        return item is null ? NotFound() : MapTaskResponse(item);
    }
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteTaskAsync(Guid id, CancellationToken cancellationToken) => await taskService.DeleteTaskAsync(OwnerId, id, cancellationToken) ? NoContent() : NotFound();
}
