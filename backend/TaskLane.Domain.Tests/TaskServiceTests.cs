using TaskLane.Application;
using TaskLane.Domain;

namespace TaskLane.Domain.Tests;

public class TaskServiceTests
{
    [Fact]
    public async Task CreateUsesAuthenticatedOwnerAndPendingStatus()
    {
        var repository = new FakeTaskRepository();
        var service = new TaskService(repository);
        var ownerId = Guid.NewGuid();
        var created = await service.CreateTaskAsync(ownerId, "  Plan  ", null, new DateOnly(2026, 1, 1), CancellationToken.None);
        Assert.Equal(ownerId, created.OwnerId);
        Assert.Equal("pending", created.Status);
        Assert.Equal("Plan", created.Title);
        Assert.Equal(created, repository.Saved);
    }

    [Fact]
    public async Task GetPassesOwnerAndCancellationToRepository()
    {
        var repository = new FakeTaskRepository();
        var service = new TaskService(repository);
        var ownerId = Guid.NewGuid();
        var taskId = Guid.NewGuid();
        using var cancellation = new CancellationTokenSource();
        await service.GetTaskByIdAsync(ownerId, taskId, cancellation.Token);
        Assert.Equal(ownerId, repository.OwnerId);
        Assert.Equal(taskId, repository.TaskId);
        Assert.Equal(cancellation.Token, repository.Token);
    }

    private sealed class FakeTaskRepository : ITaskRepository
    {
        public TaskItem? Saved { get; private set; }
        public Guid OwnerId { get; private set; }
        public Guid TaskId { get; private set; }
        public CancellationToken Token { get; private set; }
        public Task<IReadOnlyList<TaskItem>> GetTaskListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken) => Task.FromResult<IReadOnlyList<TaskItem>>([]);
        public Task<bool> UpdateTaskAsync(TaskItem item, CancellationToken cancellationToken) => Task.FromResult(false);
        public Task<bool> DeleteTaskAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken) => Task.FromResult(false);
        public Task CreateTaskAsync(TaskItem item, CancellationToken cancellationToken) { Saved = item; return Task.CompletedTask; }
        public Task<TaskItem?> GetTaskByIdAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
        {
            OwnerId = ownerId; TaskId = taskId; Token = cancellationToken;
            return Task.FromResult<TaskItem?>(null);
        }
    }
}
