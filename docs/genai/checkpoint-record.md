# Initial development checkpoint

This is a concise record of the initial development checkpoint, before the complete API and frontend were implemented. It preserves the actual reported test sequence and its limitations.

## Test-first development

1. Initial `dotnet test backend/TaskLane.Domain.Tests --nologo` failed to compile because `TaskRules` did not exist.
2. The implementation added title trimming and length limits, description limits, the three allowed statuses, and an overdue rule accepting an explicit calendar date. Seven tests then passed.
3. The first `TaskService` tests failed to compile before the service existed. After its initial implementation, nine tests passed in total.
4. `dotnet build TaskLane.sln --nologo` passed with no warnings or errors. The generated Angular scaffold also built successfully.

## Scope at the checkpoint

The task service initially supported creation and lookup through an abstract repository. Authentication, owner-scoped API/persistence enforcement, migrations, seed data, the task UI, integration tests and Docker Compose verification were not yet complete. Successful scaffold builds did not establish that those features worked.

The initial npm audit reported 15 moderate and one high finding in the full dependency graph; `npm audit --omit=dev` reported zero. See the later [dependency audit](../dependency-audit.md) for the subsequent assessment.

No untouched initial code snapshot or initial commit was retained. The current [TaskRules source](../../backend/TaskLane.Domain/TaskRules.cs) is a representative retained implementation, subsequently formatted. The exact initial model identifier was unavailable; the continuation record identified its model as `gpt-6.1-sol`.

The continuation inspected and preserved existing work before implementing the missing application behavior. Subsequent work combined implementation, regression tests, integration tests and E2E verification; it is not described as an exclusively test-first process. See [GENAI.md](../../GENAI.md) for the final assessment.
