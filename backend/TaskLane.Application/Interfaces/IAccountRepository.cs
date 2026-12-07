namespace TaskLane.Application;

public interface IAccountRepository
{
    Task<Account?> FindByEmailAsync(string email, CancellationToken cancellationToken);
    Task<Account?> FindByIdAsync(Guid id, CancellationToken cancellationToken);
    Task<bool> CreateAsync(Account account, CancellationToken cancellationToken);
}
