using TaskLane.Domain;
using Npgsql;
using TaskLane.Application;

namespace TaskLane.Infrastructure;

public sealed class TaskRepository(NpgsqlDataSource dataSource) : ITaskRepository
{
    private static TaskItem MapTaskItem(NpgsqlDataReader reader) => new(reader.GetGuid(0), reader.GetGuid(1), reader.GetString(2), reader.IsDBNull(3) ? null : reader.GetString(3), reader.GetString(4), reader.GetFieldValue<DateOnly>(5));
    public async Task CreateTaskAsync(TaskItem item, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("INSERT INTO tasks(id,owner_id,title,description,status,due_date) VALUES($1,$2,$3,$4,$5,$6)");
        AddTaskParameters(command, item);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
    private static void AddTaskParameters(NpgsqlCommand command, TaskItem item)
    {
        command.Parameters.AddWithValue(item.Id); command.Parameters.AddWithValue(item.OwnerId); command.Parameters.AddWithValue(item.Title);
        command.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = NpgsqlTypes.NpgsqlDbType.Text, Value = (object?)item.Description ?? DBNull.Value });
        command.Parameters.AddWithValue(item.Status); command.Parameters.AddWithValue(item.DueDate);
    }
    public async Task<TaskItem?> GetTaskByIdAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("SELECT id,owner_id,title,description,status,due_date FROM tasks WHERE owner_id=$1 AND id=$2");
        command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(taskId);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? MapTaskItem(reader) : null;
    }
    public async Task<IReadOnlyList<TaskItem>> GetTaskListAsync(Guid ownerId, string? search, string? status, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("SELECT id,owner_id,title,description,status,due_date FROM tasks WHERE owner_id=$1 AND ($2='' OR strpos(lower(title),lower($2))>0) AND ($3='' OR status=$3) ORDER BY due_date,id");
        command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(search ?? ""); command.Parameters.AddWithValue(status ?? "");
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var items = new List<TaskItem>();
        while (await reader.ReadAsync(cancellationToken)) items.Add(MapTaskItem(reader));
        return items;
    }
    public async Task<bool> UpdateTaskAsync(TaskItem item, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("UPDATE tasks SET title=$3,description=$4,status=$5,due_date=$6 WHERE id=$1 AND owner_id=$2");
        AddTaskParameters(command, item);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }
    public async Task<bool> DeleteTaskAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
    {
        await using var command = dataSource.CreateCommand("DELETE FROM tasks WHERE owner_id=$1 AND id=$2");
        command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(taskId);
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }
}
