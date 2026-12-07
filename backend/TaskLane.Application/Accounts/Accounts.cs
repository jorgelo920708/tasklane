using System.Net.Mail;

namespace TaskLane.Application;

public sealed record Account(Guid Id, string Name, string Email, string PasswordHash);
public interface IAccountRepository
{
    Task<Account?> FindByEmailAsync(string email, CancellationToken cancellationToken);
    Task<Account?> FindByIdAsync(Guid id, CancellationToken cancellationToken);
    Task<bool> CreateAsync(Account account, CancellationToken cancellationToken);
}
public interface IPasswordService
{
    string Hash(string password);
    bool Verify(string hash, string password);
    void VerifyUnknownAccount(string password);
}
public sealed class AccountService(IAccountRepository repository, IPasswordService passwords)
{
    public static string NormalizeEmail(string email)
    {
        var normalized = email.Trim().ToLowerInvariant();
        if (normalized.Length > 254 || !MailAddress.TryCreate(normalized, out var parsed) || parsed.Address != normalized)
            throw new ArgumentException("Enter a valid email address.");
        return normalized;
    }
    public async Task<Account> RegisterAsync(string name, string email, string password, CancellationToken cancellationToken)
    {
        name = name.Trim();
        if (name.Length is < 1 or > 100) throw new ArgumentException("Name must contain 1 to 100 characters.");
        if (password.Length is < 12 or > 128) throw new ArgumentException("Password must contain 12 to 128 characters.");
        var account = new Account(Guid.NewGuid(), name, NormalizeEmail(email), passwords.Hash(password));
        if (!await repository.CreateAsync(account, cancellationToken)) throw new DuplicateEmailException();
        return account;
    }
    public Task<Account?> GetAsync(Guid id, CancellationToken cancellationToken) => repository.FindByIdAsync(id, cancellationToken);
    public async Task<Account?> LoginAsync(string email, string password, CancellationToken cancellationToken)
    {
        var account = await repository.FindByEmailAsync(NormalizeEmail(email), cancellationToken);
        if (password.Length is < 1 or > 128) return null;
        if (account is null)
        {
            passwords.VerifyUnknownAccount(password);
            return null;
        }
        return passwords.Verify(account.PasswordHash, password) ? account : null;
    }
}
public sealed class DuplicateEmailException : Exception;
