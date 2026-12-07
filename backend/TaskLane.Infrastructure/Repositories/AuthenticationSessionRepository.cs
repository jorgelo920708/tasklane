using Npgsql;
using TaskLane.Application;

namespace TaskLane.Infrastructure;

public sealed class AuthenticationSessionRepository(NpgsqlDataSource dataSource) : IAuthenticationSessionRepository
{
    public async Task CreateSessionAsync(AuthenticationSession session, string tokenHash, CancellationToken cancellationToken)
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await using var command = new NpgsqlCommand("INSERT INTO auth_sessions(id,user_id,expires_at) VALUES($1,$2,$3)", connection, transaction);
        command.Parameters.AddWithValue(session.Id);
        command.Parameters.AddWithValue(session.UserId);
        command.Parameters.AddWithValue(session.ExpiresAt);
        await command.ExecuteNonQueryAsync(cancellationToken);
        await InsertRefreshTokenAsync(connection, transaction, session.Id, tokenHash, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<AuthenticationSession?> RotateRefreshTokenAsync(string tokenHash, string replacementHash, DateTime now, CancellationToken cancellationToken)
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        // Lock the session before changing any token. Revocation and rotation serialize on this row.
        AuthenticationSession session;
        await using (var lookup = new NpgsqlCommand("SELECT id,user_id,expires_at,revoked_at FROM auth_sessions WHERE id=(SELECT session_id FROM auth_refresh_tokens WHERE token_hash=$1) FOR UPDATE", connection, transaction))
        {
            lookup.Parameters.AddWithValue(tokenHash);
            await using var reader = await lookup.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken) || !reader.IsDBNull(3) || reader.GetDateTime(2) <= now) return null;
            session = new AuthenticationSession(reader.GetGuid(0), reader.GetGuid(1), reader.GetDateTime(2));
        }

        await using var consume = new NpgsqlCommand("UPDATE auth_refresh_tokens SET consumed_at=$2 WHERE token_hash=$1 AND consumed_at IS NULL", connection, transaction);
        consume.Parameters.AddWithValue(tokenHash);
        consume.Parameters.AddWithValue(now);
        if (await consume.ExecuteNonQueryAsync(cancellationToken) != 1)
        {
            // A consumed refresh token was presented again; invalidate the entire session.
            await using var revoke = new NpgsqlCommand("UPDATE auth_sessions SET revoked_at=$2 WHERE id=$1", connection, transaction);
            revoke.Parameters.AddWithValue(session.Id);
            revoke.Parameters.AddWithValue(now);
            await revoke.ExecuteNonQueryAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return null;
        }

        await InsertRefreshTokenAsync(connection, transaction, session.Id, replacementHash, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return session;
    }

    public async Task<bool> IsSessionActiveAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("SELECT EXISTS(SELECT 1 FROM auth_sessions WHERE id=$1 AND user_id=$2 AND expires_at>$3 AND revoked_at IS NULL)");
        command.Parameters.AddWithValue(sessionId);
        command.Parameters.AddWithValue(userId);
        command.Parameters.AddWithValue(now);
        return (bool)(await command.ExecuteScalarAsync(cancellationToken))!;
    }

    public async Task RevokeSessionAsync(Guid sessionId, Guid userId, DateTime now, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("UPDATE auth_sessions SET revoked_at=$3 WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL");
        command.Parameters.AddWithValue(sessionId);
        command.Parameters.AddWithValue(userId);
        command.Parameters.AddWithValue(now);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task RevokeSessionByRefreshTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("UPDATE auth_sessions SET revoked_at=$2 WHERE id=(SELECT session_id FROM auth_refresh_tokens WHERE token_hash=$1) AND revoked_at IS NULL");
        command.Parameters.AddWithValue(tokenHash);
        command.Parameters.AddWithValue(now);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task InsertRefreshTokenAsync(NpgsqlConnection connection, NpgsqlTransaction transaction, Guid sessionId, string tokenHash, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand("INSERT INTO auth_refresh_tokens(token_hash,session_id) VALUES($1,$2)", connection, transaction);
        command.Parameters.AddWithValue(tokenHash);
        command.Parameters.AddWithValue(sessionId);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
}
