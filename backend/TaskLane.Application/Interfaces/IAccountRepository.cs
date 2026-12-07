namespace TaskLane.Application;

public interface IAccountRepository
{
    Task<Account?> FindAccountByEmailAsync(string email, CancellationToken cancellationToken);
    Task<Account?> FindAccountByIdAsync(Guid id, CancellationToken cancellationToken);
    Task<bool> CreateAccountAsync(Account account, CancellationToken cancellationToken);
}
