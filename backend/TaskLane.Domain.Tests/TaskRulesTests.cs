using TaskLane.Domain;

namespace TaskLane.Domain.Tests;

public class TaskRulesTests
{
    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void RejectsBlankTitle(string title) => Assert.Throws<ArgumentException>(() => TaskRules.Validate(title, null, "pending"));

    [Fact]
    public void TrimsValidTitle() => Assert.Equal("Read", TaskRules.Validate("  Read  ", null, "pending"));

    [Fact]
    public void RejectsUnknownStatus() => Assert.Throws<ArgumentException>(() => TaskRules.Validate("Read", null, "overdue"));

    [Fact]
    public void RejectsLongDescription() => Assert.Throws<ArgumentException>(() => TaskRules.Validate("Read", new string('x', 2001), "pending"));

    [Fact]
    public void PastDueUnfinishedTasksAreOverdue() => Assert.True(TaskRules.IsOverdue(new DateOnly(2026, 1, 1), "pending", new DateOnly(2026, 1, 2)));

    [Fact]
    public void CompletedAndDueTodayAreNotOverdue()
    {
        Assert.False(TaskRules.IsOverdue(new DateOnly(2026, 1, 1), "completed", new DateOnly(2026, 1, 2)));
        Assert.False(TaskRules.IsOverdue(new DateOnly(2026, 1, 2), "pending", new DateOnly(2026, 1, 2)));
    }
}
