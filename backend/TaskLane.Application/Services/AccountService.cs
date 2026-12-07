using System.Net.Mail;

namespace TaskLane.Application;

public sealed class AccountService(IAccountRepository repository, IPasswordService passwords)
{
    public static string NormalizeEmail(string email)
    {
        var normalized = email.Trim().ToLowerInvariant();
        if (normalized.Length > 254 || !MailAddress.TryCreate(normalized, out var parsed) || parsed.Address != normalized)
            throw new ArgumentException("Enter a valid email address.");
        return normalized;
    }
    public async Task<Account> RegisterAccountAsync(string name, string email, string password, CancellationToken cancellationToken)
    {
        name = name.Trim();
        if (name.Length is < 1 or > 100) throw new ArgumentException("Name must contain 1 to 100 characters.");
        if (password.Length is < 12 or > 128) throw new ArgumentException("Password must contain 12 to 128 characters.");
        var account = new Account(Guid.NewGuid(), name, NormalizeEmail(email), passwords.Hash(password));
        if (!await repository.CreateAccountAsync(account, cancellationToken)) throw new DuplicateEmailException();
        return account;
    }
    public Task<Account?> GetAccountByIdAsync(Guid id, CancellationToken cancellationToken) => repository.FindAccountByIdAsync(id, cancellationToken);
    public async Task<Account?> AuthenticateAccountAsync(string email, string password, CancellationToken cancellationToken)
    {
        var account = await repository.FindAccountByEmailAsync(NormalizeEmail(email), cancellationToken);
        if (password.Length is < 1 or > 128) return null;
        if (account is null)
        {
            passwords.VerifyUnknownAccount(password);
            return null;
        }
        return passwords.Verify(account.PasswordHash, password) ? account : null;
    }
}
