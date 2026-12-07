namespace TaskLane.Domain;

public static class TaskRules
{
    public static string Validate(string title, string? description, string status)
    {
        var trimmedTitle = title?.Trim() ?? "";
        if (trimmedTitle.Length is 0 or > 200) throw new ArgumentException("Title must contain 1 to 200 characters.");
        if (description?.Length > 2000) throw new ArgumentException("Description must be at most 2000 characters.");
        if (status is not ("pending" or "inProgress" or "completed")) throw new ArgumentException("Invalid status.");
        return trimmedTitle;
    }
    public static bool IsOverdue(DateOnly dueDate, string status, DateOnly today) => dueDate < today && status != "completed";
}
