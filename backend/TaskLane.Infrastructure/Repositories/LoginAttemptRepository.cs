using Npgsql;
using TaskLane.Application;

namespace TaskLane.Infrastructure;

public sealed class LoginAttemptRepository(NpgsqlDataSource dataSource) : ILoginAttemptRepository
{
    public async Task<bool> TryRecordLoginAttemptAsync(string emailHash, DateTime now, CancellationToken cancellationToken)
    {
        // The atomic upsert makes the account limit shared by all API replicas.
        await using var command = dataSource.CreateCommand("""
            INSERT INTO auth_login_attempts(email_hash,window_ends_at,attempts) VALUES($1,$3,1)
            ON CONFLICT(email_hash) DO UPDATE SET
                attempts=CASE WHEN auth_login_attempts.window_ends_at <= $2 THEN 1 ELSE LEAST(auth_login_attempts.attempts+1,11) END,
                window_ends_at=CASE WHEN auth_login_attempts.window_ends_at <= $2 THEN $3 ELSE auth_login_attempts.window_ends_at END
            RETURNING attempts
            """);
        command.Parameters.AddWithValue(emailHash);
        command.Parameters.AddWithValue(now);
        command.Parameters.AddWithValue(now.AddMinutes(5));
        return (int)(await command.ExecuteScalarAsync(cancellationToken))! <= 10;
    }
}
