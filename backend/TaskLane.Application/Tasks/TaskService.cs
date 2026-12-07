using TaskLane.Domain;

namespace TaskLane.Application;


public interface ITaskRepository
{
    Task SaveAsync(TaskItem item, CancellationToken cancellationToken);
    Task<TaskItem?> GetAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken);
    Task<IReadOnlyList<TaskItem>> ListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken);
    Task<bool> UpdateAsync(TaskItem item, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken);
}
public sealed class TaskService(ITaskRepository repository)
{
    public async Task<TaskItem> CreateAsync(Guid ownerId, string title, string? description, DateOnly dueDate, CancellationToken cancellationToken)
    {
        ValidateDate(dueDate);
        var item = new TaskItem(Guid.NewGuid(), ownerId, TaskRules.Validate(title, description, "pending"), description, "pending", dueDate);
        await repository.SaveAsync(item, cancellationToken);
        return item;
    }
    public Task<TaskItem?> GetAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken) => repository.GetAsync(ownerId, taskId, cancellationToken);
    public Task<IReadOnlyList<TaskItem>> ListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken)
    {
        if (status is not null) TaskRules.Validate("filter", null, status);
        if (search?.Length > 200) throw new ArgumentException("Search must be at most 200 characters.");
        return repository.ListAsync(ownerId, search?.Trim(), status, cancellationToken);
    }
    public async Task<TaskItem?> UpdateAsync(Guid ownerId, Guid taskId, string title, string? description, string status, DateOnly dueDate, CancellationToken cancellationToken)
    {
        ValidateDate(dueDate);
        var item = new TaskItem(taskId, ownerId, TaskRules.Validate(title, description, status), description, status, dueDate);
        return await repository.UpdateAsync(item, cancellationToken) ? item : null;
    }
    public Task<bool> DeleteAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken) => repository.DeleteAsync(ownerId, taskId, cancellationToken);
    private static void ValidateDate(DateOnly dueDate)
    {
        if (dueDate == default) throw new ArgumentException("A valid due date is required.");
    }
}
