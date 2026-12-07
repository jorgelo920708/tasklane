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
