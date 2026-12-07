using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.IdentityModel.Tokens;
using TaskLane.Application;

namespace TaskLane.Api.Authentication;

public sealed record AccessGrant(string Token, int ExpiresIn);

public sealed class JwtTokenService(SymmetricSecurityKey signingKey)
{
    public const string Issuer = "TaskLane";
    public const string Audience = "TaskLane.Api";
    public const int LifetimeSeconds = 900;

    public AccessGrant Issue(AuthenticationSession session)
    {
        var now = DateTime.UtcNow;
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, session.UserId.ToString()),
            new Claim("sid", session.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim(JwtRegisteredClaimNames.Iat, new DateTimeOffset(now).ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture), ClaimValueTypes.Integer64)
        };
        var expiry = session.ExpiresAt < now.AddSeconds(LifetimeSeconds) ? session.ExpiresAt : now.AddSeconds(LifetimeSeconds);
        var token = new JwtSecurityToken(Issuer, Audience, claims, now, expiry, new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256));
        return new AccessGrant(new JwtSecurityTokenHandler().WriteToken(token), Math.Max(0, (int)(expiry - now).TotalSeconds));
    }

    public static SymmetricSecurityKey LoadSigningKey(IConfiguration configuration)
    {
        var configured = configuration["Authentication:JwtSigningKey"];
        if (!string.IsNullOrWhiteSpace(configured))
            return ParseKey(configured);

        // Only the single-instance demonstration can generate its own persistent key.
        if (!configuration.GetValue<bool>("Demo:Enabled"))
            throw new InvalidOperationException("Authentication:JwtSigningKey must contain a base64-encoded signing key.");

        // Accept the existing deployment's mounted key directory during migration.
        var directory = configuration["Authentication:JwtKeyDirectory"] ?? configuration["DataProtection:KeyDirectory"];
        if (string.IsNullOrWhiteSpace(directory))
            throw new InvalidOperationException("A signing key or a demo key directory must be configured.");

        Directory.CreateDirectory(directory);
        var path = Path.Combine(directory, "tasklane-jwt.key");
        if (!File.Exists(path))
        {
            var temporaryPath = Path.Combine(directory, $".jwt-{Guid.NewGuid():N}.tmp");
            try
            {
                var options = new FileStreamOptions { Mode = FileMode.CreateNew, Access = FileAccess.Write, Share = FileShare.None };
                if (!OperatingSystem.IsWindows())
                    options.UnixCreateMode = UnixFileMode.UserRead | UnixFileMode.UserWrite;
                using (var writer = new StreamWriter(new FileStream(temporaryPath, options)))
                    writer.Write(Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));
                try { File.Move(temporaryPath, path, overwrite: false); }
                catch (IOException) when (File.Exists(path)) { }
            }
            finally
            {
                File.Delete(temporaryPath);
            }
        }
        return ParseKey(File.ReadAllText(path).Trim());
    }

    private static SymmetricSecurityKey ParseKey(string encoded)
    {
        var key = Convert.FromBase64String(encoded);
        if (key.Length < 32)
            throw new InvalidOperationException("The JWT signing key must be at least 256 bits.");
        return new SymmetricSecurityKey(key);
    }
}
