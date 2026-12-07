using Npgsql;
using TaskLane.Application;

namespace TaskLane.Infrastructure;

public sealed class AccountRepository(NpgsqlDataSource dataSource) : IAccountRepository
{
    public async Task<Account?> FindByEmailAsync(string email, CancellationToken cancellationToken) => await FindAsync("email", email, cancellationToken);
    public async Task<Account?> FindByIdAsync(Guid id, CancellationToken cancellationToken) => await FindAsync("id", id, cancellationToken);
    private async Task<Account?> FindAsync(string column, object value, CancellationToken cancellationToken)
    {
        // column is selected exclusively by the two methods above, never from request data.
        await using var command = dataSource.CreateCommand($"SELECT id,name,email,password_hash FROM users WHERE {column} = $1");
        command.Parameters.AddWithValue(value);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? new Account(reader.GetGuid(0), reader.GetString(1), reader.GetString(2), reader.GetString(3)) : null;
    }
    public async Task<bool> CreateAsync(Account account, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING");
        command.Parameters.AddWithValue(account.Id); command.Parameters.AddWithValue(account.Name);
        command.Parameters.AddWithValue(account.Email); command.Parameters.AddWithValue(account.PasswordHash);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }
}
