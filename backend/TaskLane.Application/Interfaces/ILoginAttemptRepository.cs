namespace TaskLane.Application;

public interface ILoginAttemptRepository
{
    Task<bool> TryRecordLoginAttemptAsync(string emailHash, DateTime now, CancellationToken cancellationToken);
}
