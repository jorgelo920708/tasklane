using System.Reflection;
using Npgsql;
using TaskLane.Application;

namespace TaskLane.Infrastructure;

public static class DatabasePreparation
{
    public static async Task EnsureDatabaseAsync(string connectionString, CancellationToken cancellationToken)
    {
        var configuration = new NpgsqlConnectionStringBuilder(connectionString);
        var databaseName = configuration.Database ?? throw new InvalidOperationException("Database name is required.");
        configuration.Database = "postgres";
        await using var connection = new NpgsqlConnection(configuration.ConnectionString);
        await connection.OpenAsync(cancellationToken);
        await using var exists = new NpgsqlCommand("SELECT 1 FROM pg_database WHERE datname=$1", connection);
        exists.Parameters.AddWithValue(databaseName);
        if (await exists.ExecuteScalarAsync(cancellationToken) is null)
        {
            using var quoting = new NpgsqlCommandBuilder();
            await using var create = new NpgsqlCommand($"CREATE DATABASE {quoting.QuoteIdentifier(databaseName)}", connection);
            await create.ExecuteNonQueryAsync(cancellationToken);
        }
    }
    public static async Task PrepareDatabaseAsync(NpgsqlDataSource dataSource, bool seedDemo, CancellationToken cancellationToken)
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        await ExecuteSqlAsync("SELECT pg_advisory_xact_lock(8123001); CREATE TABLE IF NOT EXISTS schema_migrations(version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())", connection, transaction, cancellationToken);
        var assembly = typeof(DatabasePreparation).Assembly;
        foreach (var resource in assembly.GetManifestResourceNames().Where(name => name.EndsWith(".sql", StringComparison.Ordinal)).Order())
        {
            await using var check = new NpgsqlCommand("SELECT 1 FROM schema_migrations WHERE version=$1", connection, transaction);
            check.Parameters.AddWithValue(resource);
            if (await check.ExecuteScalarAsync(cancellationToken) is not null) continue;
            using var stream = assembly.GetManifestResourceStream(resource) ?? throw new InvalidOperationException(resource);
            using var reader = new StreamReader(stream);
            await ExecuteSqlAsync(await reader.ReadToEndAsync(cancellationToken), connection, transaction, cancellationToken);
            await using var record = new NpgsqlCommand("INSERT INTO schema_migrations(version) VALUES($1)", connection, transaction);
            record.Parameters.AddWithValue(resource);
            await record.ExecuteNonQueryAsync(cancellationToken);
        }
        await ExecuteSqlAsync("DELETE FROM auth_sessions WHERE expires_at <= now(); DELETE FROM auth_login_attempts WHERE window_ends_at <= now()", connection, transaction, cancellationToken);
        if (seedDemo)
        {
            var passwords = new PasswordService();
            foreach (var (name, email, title) in new[] { ("Alex Morgan", "alex@tasklane.local", "Prepare interview notes"), ("Sam Rivera", "sam@tasklane.local", "Review project outline") })
            {
                var ownerId = Guid.NewGuid();
                await using var insert = new NpgsqlCommand("INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING", connection, transaction);
                insert.Parameters.AddWithValue(ownerId); insert.Parameters.AddWithValue(name); insert.Parameters.AddWithValue(email); insert.Parameters.AddWithValue(passwords.Hash("TaskLane!2026"));
                if (await insert.ExecuteNonQueryAsync(cancellationToken) != 1) continue;
                foreach (var (taskTitle, status, offset) in new[] { (title, "pending", 2), ("Review yesterday's notes", "inProgress", -1), ("Set up TaskLane", "completed", 0) })
                {
                    await using var task = new NpgsqlCommand("INSERT INTO tasks(id,owner_id,title,status,due_date) VALUES($1,$2,$3,$4,$5)", connection, transaction);
                    task.Parameters.AddWithValue(Guid.NewGuid()); task.Parameters.AddWithValue(ownerId); task.Parameters.AddWithValue(taskTitle);
                    task.Parameters.AddWithValue(status); task.Parameters.AddWithValue(DateOnly.FromDateTime(DateTime.UtcNow).AddDays(offset));
                    await task.ExecuteNonQueryAsync(cancellationToken);
                }
            }
        }
        await transaction.CommitAsync(cancellationToken);
    }
    private static async Task ExecuteSqlAsync(string sql, NpgsqlConnection connection, NpgsqlTransaction transaction, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand(sql, connection, transaction);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
}
