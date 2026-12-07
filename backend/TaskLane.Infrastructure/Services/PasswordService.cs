using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using TaskLane.Application;

namespace TaskLane.Infrastructure;

public sealed class PasswordService : IPasswordService
{
    private readonly PasswordHasher<object> hasher = new();
    private readonly object subject = new();
    private readonly string dummyHash;

    public PasswordService()
    {
        dummyHash = hasher.HashPassword(subject, Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
    }

    public void VerifyUnknownAccount(string password) => _ = Verify(dummyHash, password);
    public string Hash(string password) => hasher.HashPassword(subject, password);
    public bool Verify(string hash, string password) => hasher.VerifyHashedPassword(subject, hash, password) != PasswordVerificationResult.Failed;
}
