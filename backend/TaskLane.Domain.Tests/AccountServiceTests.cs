using TaskLane.Application;

namespace TaskLane.Domain.Tests;

public class AccountServiceTests
{
    [Theory]
    [InlineData("invalid")]
    [InlineData("Alex <alex@example.test>")]
    [InlineData("")]
    public void RejectsInvalidEmail(string email) => Assert.Throws<ArgumentException>(() => AccountService.NormalizeEmail(email));
    [Fact]
    public async Task RegistrationNormalizesAndHashes()
    {
        var repository = new AccountStub();
        var service = new AccountService(repository, new PasswordStub());
        var account = await service.RegisterAccountAsync(" Alex ", " Alex@Example.Test ", "LongPassword123!", CancellationToken.None);
        Assert.Equal("Alex", account.Name);
        Assert.Equal("alex@example.test", account.Email);
        Assert.Equal("hashed:LongPassword123!", account.PasswordHash);
        Assert.Same(account, repository.Account);
        Assert.NotNull(await service.AuthenticateAccountAsync("ALEX@example.test", "LongPassword123!", CancellationToken.None));
        Assert.Null(await service.AuthenticateAccountAsync("alex@example.test", "wrong", CancellationToken.None));
        Assert.Null(await service.AuthenticateAccountAsync("missing@example.test", "wrong", CancellationToken.None));
        await Assert.ThrowsAsync<DuplicateEmailException>(() => service.RegisterAccountAsync("Another", "alex@example.test", "LongPassword123!", CancellationToken.None));
    }
    [Theory]
    [InlineData(" ", "LongPassword123!")]
    [InlineData("Alex", "short")]
    public async Task RegistrationRejectsInvalidFields(string name, string password) => await Assert.ThrowsAsync<ArgumentException>(() => new AccountService(new AccountStub(), new PasswordStub()).RegisterAccountAsync(name, "alex@example.test", password, CancellationToken.None));
    private sealed class PasswordStub : IPasswordService
    {
        public string Hash(string password) => "hashed:" + password;
        public bool Verify(string hash, string password) => hash == Hash(password);
        public void VerifyUnknownAccount(string password) => _ = Verify("dummy", password);
    }
    private sealed class AccountStub : IAccountRepository
    {
        public Account? Account { get; private set; }
        public Task<bool> CreateAccountAsync(Account account, CancellationToken cancellationToken)
        {
            if (Account is not null) return Task.FromResult(false);
            Account = account; return Task.FromResult(true);
        }
        public Task<Account?> FindAccountByEmailAsync(string email, CancellationToken cancellationToken) => Task.FromResult(Account?.Email == email ? Account : null);
        public Task<Account?> FindAccountByIdAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(Account?.Id == id ? Account : null);
    }
}
