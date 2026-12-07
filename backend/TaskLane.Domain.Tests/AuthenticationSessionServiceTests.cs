using System.Security.Cryptography;
using System.Text;
using TaskLane.Application;

namespace TaskLane.Domain.Tests;

public sealed class AuthenticationSessionServiceTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task LoginCreatesSevenDaySessionAndPersistsOnlyTokenHash()
    {
        var accounts = new AccountStub();
        var sessions = new SessionStub();
        var attempts = new AttemptStub();
        var service = Create(accounts, sessions, attempts);
        var grant = await service.AuthenticateAndStartSessionAsync(" USER@EXAMPLE.TEST ", "correct", null, CancellationToken.None);
        Assert.NotNull(grant);
        Assert.Equal(accounts.Account.Id, grant.Session.UserId);
        Assert.Equal(Now.UtcDateTime.AddDays(7), grant.Session.ExpiresAt);
        Assert.Equal(64, grant.RefreshToken.Length);
        Assert.Equal(Hash(grant.RefreshToken), sessions.TokenHash);
        Assert.NotEqual(grant.RefreshToken, sessions.TokenHash);
        Assert.Equal(Hash(accounts.Account.Email), attempts.EmailHash);
        Assert.True(await service.IsSessionActiveAsync(grant.Session.Id, grant.Session.UserId, CancellationToken.None));
    }

    [Fact]
    public async Task RefreshPassesOnlyHashesAndPreservesAbsoluteSessionExpiry()
    {
        var sessions = new SessionStub();
        var service = Create(new AccountStub(), sessions, new AttemptStub());
        var first = await service.AuthenticateAndStartSessionAsync("user@example.test", "correct", null, CancellationToken.None);
        Assert.NotNull(first);
        var second = await service.RefreshSessionAsync(first.RefreshToken, CancellationToken.None);
        Assert.NotNull(second);
        Assert.NotEqual(first.RefreshToken, second.RefreshToken);
        Assert.Equal(first.Session, second.Session);
        Assert.Equal(Hash(first.RefreshToken), sessions.ConsumedHash);
        Assert.Equal(Hash(second.RefreshToken), sessions.TokenHash);
        await service.RevokeSessionByRefreshTokenAsync(second.RefreshToken, CancellationToken.None);
        Assert.Equal(Hash(second.RefreshToken), sessions.RevokedHash);
    }

    [Fact]
    public async Task InvalidRefreshAndThrottledLoginDoNotReachAccountLookup()
    {
        var accounts = new AccountStub();
        var sessions = new SessionStub();
        var service = Create(accounts, sessions, new AttemptStub { Allowed = false });
        Assert.Null(await service.RefreshSessionAsync("invalid", CancellationToken.None));
        Assert.Null(await service.RefreshSessionAsync(null, CancellationToken.None));
        Assert.Equal(0, sessions.Rotations);
        await Assert.ThrowsAsync<LoginRateLimitException>(() => service.AuthenticateAndStartSessionAsync("user@example.test", "wrong", null, CancellationToken.None));
        Assert.Equal(0, accounts.Lookups);
    }

    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    private static AuthenticationSessionService Create(AccountStub accounts, SessionStub sessions, AttemptStub attempts) =>
        new(new AccountService(accounts, new PasswordStub()), sessions, attempts, new FixedClock());

    private sealed class FixedClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed class PasswordStub : IPasswordService
    {
        public string Hash(string password) => password;
        public bool Verify(string hash, string password) => hash == password;
        public void VerifyUnknownAccount(string password) { }
    }

    private sealed class AccountStub : IAccountRepository
    {
        public Account Account { get; } = new(Guid.NewGuid(), "User", "user@example.test", "correct");
        public int Lookups { get; private set; }
        public Task<Account?> FindAccountByEmailAsync(string email, CancellationToken cancellationToken)
        {
            Lookups++;
            return Task.FromResult<Account?>(email == Account.Email ? Account : null);
        }
        public Task<Account?> FindAccountByIdAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult<Account?>(id == Account.Id ? Account : null);
        public Task<bool> CreateAccountAsync(Account account, CancellationToken cancellationToken) => Task.FromResult(true);
    }

    private sealed class AttemptStub : ILoginAttemptRepository
    {
        public bool Allowed { get; init; } = true;
        public string? EmailHash { get; private set; }
        public Task<bool> TryRecordLoginAttemptAsync(string emailHash, DateTime now, CancellationToken cancellationToken)
        {
            EmailHash = emailHash;
            return Task.FromResult(Allowed);
        }
    }

    private sealed class SessionStub : IAuthenticationSessionRepository
    {
        public AuthenticationSession? Session { get; private set; }
        public string? TokenHash { get; private set; }
        public string? ConsumedHash { get; private set; }
        public string? RevokedHash { get; private set; }
        public int Rotations { get; private set; }
        public Task CreateSessionAsync(AuthenticationSession session, string tokenHash, CancellationToken cancellationToken)
        {
            Session = session;
            TokenHash = tokenHash;
            return Task.CompletedTask;
        }
        public Task<AuthenticationSession?> RotateRefreshTokenAsync(string tokenHash, string replacementHash, DateTime now, CancellationToken cancellationToken)
        {
            Rotations++;
            ConsumedHash = tokenHash;
            TokenHash = replacementHash;
            return Task.FromResult(Session);
        }
        public Task<bool> IsSessionActiveAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken) =>
            Task.FromResult(Session?.Id == sessionId && Session.UserId == userId);
        public Task RevokeSessionAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken) => Task.CompletedTask;
        public Task RevokeSessionByRefreshTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken)
        {
            RevokedHash = tokenHash;
            return Task.CompletedTask;
        }
    }
}
