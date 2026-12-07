# Generative AI — TaskLane

## 1. Objective

Use generative AI to develop a RESTful task-management API with a title, description, status, due date and associated user. The exercise is intended to demonstrate effective prompting, critical evaluation of generated code and verification against functional and security requirements.

TaskLane uses ASP.NET Core, PostgreSQL with Npgsql/ADO.NET, and an Angular frontend. Codex was used as a development tool; the application itself has no runtime AI dependency. The exact model used in the initial session was not recorded.

## 2. Prompt strategy

The implementation was guided by a detailed prompt defining the product requirements, architectural boundaries, prohibited libraries, authentication, persistence, testing conventions and acceptance criteria. It specified observable behavior rather than leaving implementation and security decisions entirely to the model.

### Representative excerpts from the actual initial prompt

**Ownership and authorization**

```text
- Every task belongs to its authenticated owner.
- Determine ownership from the authenticated server-side identity.
- Do not trust a client-supplied userId as the authority for ownership.
- Enforce ownership in every task read and mutation.
- Changing a task identifier must not grant access to another user's task.
```

**Persistence**

```text
Use PostgreSQL with Npgsql and ADO.NET.

Implement:

- Parameterized SQL.
- Explicit result mapping.
- Versioned SQL migration scripts.
- A record of applied migrations.
- Transactions when required.
- Database integrity constraints.
- Unique email addresses with a documented normalization policy.
- A relationship between users and their tasks.
- Concrete repositories for meaningful data-access boundaries.
```

The original prompt also specified Clean Architecture, separate accounts/tasks API areas, the `due_date` contract, server-side validation, Jasmine, RxJS TestScheduler, real PostgreSQL integration tests and Cucumber E2E scenarios.

A subsequent prompt directed the tool to complete the missing implementation, verify database initialization, exercise actual user flows and report failures rather than treating a successful scaffold build as a completed application.

Source prompts: [Initial implementation prompt](docs/genai/original-prompt.txt) · [Continuation prompt](docs/genai/continuation-prompt.txt). The excerpts above are verbatim; the continuation copy redacts personal filesystem paths.

## 3. Representative generated code

The earliest retained implementation covers task validation and overdue calculation. The initial test runs failed before those rules existed, then passed after their implementation. The following rule remains in the [domain source](backend/TaskLane.Domain/TaskRules.cs):

```csharp
public static bool IsOverdue(DateOnly dueDate, string status, DateOnly today) =>
    dueDate < today && status != "completed";
```

An untouched snapshot of the initial complete API output was not retained. The following excerpts are from the resulting, reviewed AI-assisted implementation, not a reconstruction of the original output.

### Owner-scoped task retrieval

The [TasksController](backend/TaskLane.Api/Controllers/TasksController.cs) is protected by `[Authorize]`. Its `OwnerId` comes from the authenticated identity, rather than from an arbitrary user ID supplied in the request.

```csharp
private Guid OwnerId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

[HttpGet("{id:guid}")]
public async Task<ActionResult<TaskResponse>> Get(Guid id, CancellationToken cancellationToken)
{
    var item = await taskService.GetAsync(OwnerId, id, cancellationToken);
    return item is null ? NotFound() : Map(item);
}
```

The [repository](backend/TaskLane.Infrastructure/Repositories.cs) enforces the same ownership boundary directly in its parameterized SQL. Both the owner and task identifiers are required for a match.

```csharp
public async Task<TaskItem?> GetAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
{
    await using var command = dataSource.CreateCommand("SELECT id,owner_id,title,description,status,due_date FROM tasks WHERE owner_id=$1 AND id=$2");
    command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(taskId);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    return await reader.ReadAsync(cancellationToken) ? Map(reader) : null;
}
```

This prevents a foreign task ID from granting access to another user's data. Update and delete queries use the same ownership constraint; the integration suite verifies that unauthorized access returns 404.

## 4. Critical review and improvements

Generated code was evaluated against the exercise constraints, source inspection, build diagnostics, dependency advisories and automated test results. The following are concrete decisions and observed corrections, rather than hypothetical examples.

| Finding or design concern | Decision or correction | Validation |
| --- | --- | --- |
| Initial application logic did not yet provide authentication or persistent, owner-scoped CRUD. | Completed the API, application services and Npgsql repositories with authenticated ownership enforced at the database boundary. | Integration tests exercise foreign-owner reads, updates and deletes. |
| Constructor-dependent Angular initialization and reducer typing caused compilation failures. | Preserved constructor injection, corrected class field initialization settings and added explicit reducer types. | Strict type checks and production build passed. |
| The initial Testcontainers dependency introduced high-severity SSH.NET advisories. | Updated Testcontainers within its major version and replaced an obsolete constructor with the supported image-based constructor. | Restore and real PostgreSQL integration tests passed. |
| Npgsql connection-pool ownership needed clarification. | Registered `NpgsqlDataSource` through a singleton factory so the service provider manages its lifetime. | Build, integration tests and database lifecycle checks passed. |
| A generated critical-CSS loading strategy conflicted with the Content Security Policy. | Disabled critical CSS inlining rather than weakening the CSP. | Browser inspection confirmed correctly styled controls; integrated tests passed. |
| A static reverse-proxy upstream could become stale after an API redeployment. | Configured Nginx to resolve the private API hostname dynamically. | An existing authenticated session and stored task survived an actual hosted API redeployment. |

## 5. Security and edge cases

| Concern | Implemented behavior |
| --- | --- |
| Authentication | ASP.NET Core cookie authentication; HTTP-only, SameSite=Strict cookies and Secure cookies for the HTTPS deployment. |
| Password storage | ASP.NET Core Identity PasswordHasher with salted PBKDF2 hashes; hashes are not returned by the API. |
| Authorization | Owner identity comes from the authenticated claim. Client-supplied user IDs cannot override it. |
| SQL injection | Request values are passed as Npgsql parameters rather than interpolated into SQL. |
| Invalid input | Blank or oversized titles, oversized descriptions, invalid statuses and missing/invalid due dates are rejected. |
| Calendar dates | `DateOnly`, PostgreSQL `date` and string-based frontend dates preserve calendar values; overdue is derived from the UTC date. |
| Database initialization | Versioned transactional migrations and idempotent demo seeds preserve existing records and edits. |
| Request failures | NgRx effects handle failures within the request stream so subsequent actions can still execute. |

## 6. Testing and validation

The following results come from the recorded implementation and deployment runs. The initial domain and application-service tests used a red/green approach; later features also received regression and integration tests. The entire application is not claimed to have been developed exclusively test-first.

| Verification | Recorded result |
| --- | --- |
| Backend unit tests (xUnit) | 15 passed |
| API/PostgreSQL integration tests (Testcontainers) | 5 passed |
| Frontend unit tests (Jasmine) | 69 passed |
| Cucumber + Playwright E2E | 7 scenarios / 27 steps passed, locally and against the hosted application |
| Static checks | ESLint, Stylelint, Prettier, strict TypeScript and .NET formatting passed |
| Build and startup | .NET and Angular builds passed; Docker Compose initialized a fresh database and healthy services |
| Persistence | Tasks, calendar dates, session and seed counts survived a normal restart; hosted session and data survived API redeployment |
| CI | Successful GitHub Actions verification on Ubuntu/x86_64 |

Frontend coverage from the final task-table verification:

| Statements | Branches | Functions | Lines |
| ---: | ---: | ---: | ---: |
| 93.49% | 89.61% | 93.25% | 97.16% |

**Evidence:** [Initial test checkpoint](docs/genai/checkpoint-record.md), [integration test source](backend/TaskLane.IntegrationTests/SystemTests.cs), [local verification](docs/genai/verification.txt), [frontend coverage and E2E logs](docs/genai/table-verification.txt), [deployment verification](docs/genai/railway-verification.txt), and [successful CI run](https://github.com/jorgelo920708/tasklane/actions/runs/47771351091). See the [README](README.md) for reproducible commands.

## 7. Limitations and lessons learned

- The recorded full npm audit contains 18 moderate and one high development-tooling finding; the production-only audit reported none. A compatible audit fix did not resolve the remaining findings. See the [dependency audit](docs/dependency-audit.md).
- The exercise's reference to a second API was interpreted as separate accounts and tasks API areas in one executable. This assumption has not been confirmed by Ballast Lane.
- Production hardening remains outside the exercise scope, including login abuse controls, distributed session revocation, encrypted key-ring storage, pagination and concurrent edit protection.
- An unused generated weather sample remains in the repository; it is unrelated to TaskLane's core behavior.

The central lesson is that generated code is a starting point, not proof of correctness. Explicit requirements, clear ownership boundaries, dependency review, realistic database tests and end-to-end verification are necessary to establish confidence in the implementation.
