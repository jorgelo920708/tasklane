namespace TaskLane.Application;

public interface ILoginAttemptRepository
{
    Task<bool> TryAcquireAsync(string emailHash, DateTime now, CancellationToken cancellationToken);
}
