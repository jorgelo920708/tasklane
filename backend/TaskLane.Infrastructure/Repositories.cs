using TaskLane.Domain;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Npgsql;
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
public sealed class TaskRepository(NpgsqlDataSource dataSource) : ITaskRepository
{
    private static TaskItem Map(NpgsqlDataReader reader) => new(reader.GetGuid(0), reader.GetGuid(1), reader.GetString(2), reader.IsDBNull(3) ? null : reader.GetString(3), reader.GetString(4), reader.GetFieldValue<DateOnly>(5));
    public async Task SaveAsync(TaskItem item, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("INSERT INTO tasks(id,owner_id,title,description,status,due_date) VALUES($1,$2,$3,$4,$5,$6)");
        AddParameters(command, item);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
    private static void AddParameters(NpgsqlCommand command, TaskItem item)
    {
        command.Parameters.AddWithValue(item.Id); command.Parameters.AddWithValue(item.OwnerId); command.Parameters.AddWithValue(item.Title);
        command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlTypes.NpgsqlDbType.Text, Value = (object?)item.Description ?? DBNull.Value });
        command.Parameters.AddWithValue(item.Status); command.Parameters.AddWithValue(item.DueDate);
    }
    public async Task<TaskItem?> GetAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("SELECT id,owner_id,title,description,status,due_date FROM tasks WHERE owner_id=$1 AND id=$2");
        command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(taskId);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? Map(reader) : null;
    }
    public async Task<IReadOnlyList<TaskItem>> ListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("SELECT id,owner_id,title,description,status,due_date FROM tasks WHERE owner_id=$1 AND ($2='' OR strpos(lower(title),lower($2))>0) AND ($3='' OR status=$3) ORDER BY due_date,id");
        command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(search ?? ""); command.Parameters.AddWithValue(status ?? "");
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var items = new List<TaskItem>();
        while (await reader.ReadAsync(cancellationToken)) items.Add(Map(reader));
        return items;
    }
    public async Task<bool> UpdateAsync(TaskItem item, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("UPDATE tasks SET title=$3,description=$4,status=$5,due_date=$6 WHERE id=$1 AND owner_id=$2");
        AddParameters(command, item);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }
    public async Task<bool> DeleteAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("DELETE FROM tasks WHERE owner_id=$1 AND id=$2");
        command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(taskId);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }
}
