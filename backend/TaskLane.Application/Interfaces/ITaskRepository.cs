using TaskLane.Domain;

namespace TaskLane.Application;

public interface ITaskRepository
{
    Task CreateTaskAsync(TaskItem item, CancellationToken cancellationToken);
    Task<TaskItem?> GetTaskByIdAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken);
    Task<IReadOnlyList<TaskItem>> GetTaskListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken);
    Task<bool> UpdateTaskAsync(TaskItem item, CancellationToken cancellationToken);
    Task<bool> DeleteTaskAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken);
}
