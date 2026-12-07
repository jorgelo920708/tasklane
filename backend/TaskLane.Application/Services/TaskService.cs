using TaskLane.Domain;

namespace TaskLane.Application;

public sealed class TaskService(ITaskRepository repository)
{
    public async Task<TaskItem> CreateTaskAsync(Guid ownerId, string title, string? description, DateOnly dueDate, CancellationToken cancellationToken)
    {
        ValidateDate(dueDate);
        var item = new TaskItem(Guid.NewGuid(), ownerId, TaskRules.Validate(title, description, "pending"), description, "pending", dueDate);
        await repository.CreateTaskAsync(item, cancellationToken);
        return item;
    }
    public Task<TaskItem?> GetTaskByIdAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken) => repository.GetTaskByIdAsync(ownerId, taskId, cancellationToken);
    public Task<IReadOnlyList<TaskItem>> GetTaskListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken)
    {
        if (status is not null) TaskRules.Validate("filter", null, status);
        if (search?.Length > 200) throw new ArgumentException("Search must be at most 200 characters.");
        return repository.GetTaskListAsync(ownerId, search?.Trim(), status, cancellationToken);
    }
    public async Task<TaskItem?> UpdateTaskAsync(Guid ownerId, Guid taskId, string title, string? description, string status, DateOnly dueDate, CancellationToken cancellationToken)
    {
        ValidateDate(dueDate);
        var item = new TaskItem(taskId, ownerId, TaskRules.Validate(title, description, status), description, status, dueDate);
        return await repository.UpdateTaskAsync(item, cancellationToken) ? item : null;
    }
    public Task<bool> DeleteTaskAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken) => repository.DeleteTaskAsync(ownerId, taskId, cancellationToken);
    private static void ValidateDate(DateOnly dueDate)
    {
        if (dueDate == default) throw new ArgumentException("A valid due date is required.");
    }
}
