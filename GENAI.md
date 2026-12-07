# Generative AI — TaskLane

**Tool:** Codex. The AI assistant was used to implement the task-management API under explicit architectural, security and testing requirements.

## 1. Prompt to generate the REST API

The following is the focused prompt I would use to generate the API. It condenses the requirements and constraints from the [actual implementation prompt](docs/genai/original-prompt.txt); it is not a verbatim transcript.

```text
Implement a RESTful task-management API in C# using ASP.NET Core Web API
and PostgreSQL with Npgsql/ADO.NET. Follow Clean Architecture and TDD.
Do not use Entity Framework, Dapper, Mediator or MediatR.

Assume a user model exists. Each task has an ID, title, description,
status, due_date and an associated user.

Expose authenticated endpoints:
- GET /api/tasks: list the current user's tasks.
- GET /api/tasks/{id}: retrieve one task.
- POST /api/tasks: create a task and return 201 Created.
- PUT /api/tasks/{id}: update a task.
- DELETE /api/tasks/{id}: delete a task and return 204 No Content.

Derive the owner from the authenticated identity. Never trust a user ID
provided by the client to determine ownership. Scope every database
operation to the current user. Return 404 for missing or foreign tasks
and 401 for unauthenticated requests.

Require a nonblank title, limit the description length, and accept only
pending, inProgress and completed statuses. New tasks start as pending.
Require a valid calendar due date and allow past dates. Keep the JSON
field due_date and calculate overdue without storing a separate status.

Separate controllers, use cases, domain rules and repository implementations.
Use parameterized SQL, explicit mapping, database constraints, asynchronous
I/O and cancellation tokens. Use short-lived JWT Bearer access tokens,
rotating HttpOnly refresh cookies, hashed refresh tokens, session revocation,
login throttling, password hashing and consistent ProblemDetails responses.

Write xUnit tests for business rules and use cases. Verify the API and
database against PostgreSQL using Testcontainers, including cross-user
access, invalid input and persistence. Run the tests and report actual
results. Explain assumptions and correct failures before completion.
```

## 2. Representative AI-generated output

The following excerpts are from the resulting AI-assisted implementation, after review and integration. An untouched snapshot of the initial complete API output was not retained.

From [TasksController.cs](backend/TaskLane.Api/Controllers/TasksController.cs), which is protected by `[Authorize]`:

```csharp
private Guid OwnerId => Guid.Parse(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);

[HttpGet("{id:guid}")]
public async Task<ActionResult<TaskResponse>> GetTaskByIdAsync(Guid id, CancellationToken cancellationToken)
{
    var item = await taskService.GetTaskByIdAsync(OwnerId, id, cancellationToken);
    return item is null ? NotFound() : MapTaskResponse(item);
}

[HttpPost]
public async Task<ActionResult<TaskResponse>> CreateTaskAsync(TaskWrite request, CancellationToken cancellationToken)
{
    var item = await taskService.CreateTaskAsync(OwnerId, request.Title, request.Description, request.DueDate, cancellationToken);
    return Created($"/api/tasks/{item.Id}", MapTaskResponse(item));
}
```

From [TaskRepository.cs](backend/TaskLane.Infrastructure/Repositories/TaskRepository.cs):

```csharp
public async Task<TaskItem?> GetTaskByIdAsync(Guid ownerId, Guid taskId, CancellationToken cancellationToken)
{
    await using var command = dataSource.CreateCommand("SELECT id,owner_id,title,description,status,due_date FROM tasks WHERE owner_id=$1 AND id=$2");
    command.Parameters.AddWithValue(ownerId); command.Parameters.AddWithValue(taskId);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    return await reader.ReadAsync(cancellationToken) ? MapTaskItem(reader) : null;
}
```

The controller delegates to the application service, and the repository enforces ownership directly in the query. The [complete controller](backend/TaskLane.Api/Controllers/TasksController.cs) includes all five CRUD endpoints.

## 3. How the AI suggestions were validated

- Checked that dependencies follow Clean Architecture and that persistence uses Npgsql directly, without the prohibited libraries.
- Used xUnit to validate domain rules and application behavior. Initially, `dotnet test backend/TaskLane.Domain.Tests --nologo` failed because `TaskRules` did not exist; seven tests passed after implementing the rules. The initial `TaskService` tests also failed before implementation and then passed, bringing the total to nine. The original checkpoint is preserved in [Git history](https://github.com/jorgelo920708/tasklane/blob/18af2ca56590eede78dd183eb1d83f91b24f3d14/docs/genai/checkpoint-record.md).
- Used `WebApplicationFactory` and Testcontainers to exercise the actual HTTP API against PostgreSQL, including CRUD, authentication, ownership, database constraints and migration/seed idempotence.
- Ran build, formatting and dependency checks, then exercised the integrated application using Cucumber and Playwright.

| Verification | Recorded result |
| --- | --- |
| Backend unit tests | 18 passed |
| PostgreSQL/API integration tests | 9 passed |
| Frontend unit tests | 87 passed |
| End-to-end tests | 9 scenarios / 31 steps passed |

Evidence: [CI verification](https://github.com/jorgelo920708/tasklane/actions/runs/47829826601) and [integration tests](backend/TaskLane.IntegrationTests/SystemTests.cs). The preceding run passed the build, backend tests, frontend validation (97.31% line coverage), Docker Compose startup and end-to-end tests, including JWT authorization and a write request through Swagger UI. The [session-hardening CI](https://github.com/jorgelo920708/tasklane/actions/runs/47833612622) passed the backend tests, frontend validation (97.39% line coverage), Docker Compose startup and end-to-end tests, including refresh, replay protection and revocation. The [frontend organization verification](https://github.com/jorgelo920708/tasklane/actions/runs/47839441323) also passed Angular validation (89 Jasmine tests, 97.32% line coverage), Docker Compose startup and all nine browser scenarios. The [simplified feature verification](https://github.com/jorgelo920708/tasklane/actions/runs/47842777800) passed 84 distinct Jasmine tests (97.22% line coverage), Docker Compose startup and all nine browser scenarios. Duplicate per-component facade tests were consolidated into one feature facade suite. The [global translations verification](https://github.com/jorgelo920708/tasklane/actions/runs/47850049950) passed 87 Jasmine tests (97.21% line coverage), Docker Compose startup and all nine browser scenarios. Earlier [local](docs/genai/verification.txt), [frontend](docs/genai/table-verification.txt) and [deployment](docs/genai/railway-verification.txt) logs describe the preceding cookie-based implementation, not the current authentication design. These results do not imply that every feature was developed test-first.

## 4. Corrections and improvements

| Finding | Correction and rationale |
| --- | --- |
| The initial task service supported creation and lookup only; authentication and persistent owner-scoped CRUD were unfinished. | Completed the API and repository operations, passing the authenticated owner's ID through the application and persistence layers. A successful scaffold build alone was not sufficient. |
| The first Testcontainers dependency introduced high-severity SSH.NET advisories. | Updated Testcontainers within its major version and replaced the obsolete PostgreSQL builder constructor. Restore and database integration tests subsequently passed. |
| The Npgsql data source lifetime needed explicit ownership. | Registered `NpgsqlDataSource` with a singleton factory so the container manages disposal of the connection pool. |
| The initial JWT design kept access tokens in session storage and did not revoke them at logout. | Moved access tokens to memory; added hashed, rotating refresh tokens in HttpOnly cookies, database-backed session revocation and login throttling. RxJS coordinates one refresh and a single retry. |

Dependency review also found unresolved development-tooling vulnerabilities in the full npm audit, despite a clean production-only audit. Compatible fixes were attempted; forced major upgrades were avoided. See the [audit report](docs/dependency-audit.md).

## 5. Edge cases, authentication and validation

| Concern | Handling |
| --- | --- |
| Authentication | ASP.NET Core JWT Bearer, 15-minute signed tokens, and validation of signature, issuer, audience, lifetime, subject and active session. Passwords use salted PBKDF2. |
| Session renewal and logout | A rotating HttpOnly refresh cookie restores the session. Only hashes are stored. Reuse or logout revokes the session, invalidating its access tokens. |
| Login abuse | Atomic per-email throttling and per-instance endpoint rate limits. |
| Access to another user's task | The server obtains ownership from the authenticated claim and filters all task queries and mutations by owner. Cross-user reads, updates and deletes return 404. |
| SQL injection | Request values are passed as SQL parameters rather than interpolated into query strings. |
| Invalid input | Titles are trimmed and must contain 1–200 characters. Descriptions may contain up to 2,000 characters. Invalid statuses and missing or invalid due dates are rejected. |
| Calendar dates | `DateOnly` and PostgreSQL `date` preserve dates without time-zone conversion. Leap-day values are tested; past dates are accepted. Due today and completed tasks are not overdue. |
| Duplicate registration | Email addresses are normalized and uniquely constrained; duplicate registration is rejected. |
| Repeated database initialization | Idempotent seeding and versioned migrations preserve existing user data and do not duplicate demo tasks. |

The [integration test suite](backend/TaskLane.IntegrationTests/SystemTests.cs) covers invalid requests, unauthenticated access, foreign-owner operations, invalid, expired and incorrectly signed JWTs, refresh rotation and replay, logout revocation, login throttling, email uniqueness, calendar dates and database constraints.

## Session restoration follow-up

The user reported a console 401 from `/api/accounts/refresh` and requested correct login and renewal in local Compose and Railway, while explicitly preserving the current architecture. The local checkout was fast-forwarded to the existing main branch before editing; the feature facades, NgRx organization, global routes, language files, in-memory JWTs and Web Locks coordination were retained.

An anonymous request reproduced the 401 in Railway. Startup used the strict refresh endpoint even when no session existed. Regression tests were added first: four API/PostgreSQL cases failed because the restoration endpoint did not exist, and two Angular service tests failed because startup still called `/refresh`.

The existing account controller now has POST `/api/accounts/restore`: it rotates valid refresh cookies and returns credentials, or clears missing/invalid credentials with a normal 204 anonymous result. The existing Angular authentication/session services use it at startup. Active renewal still uses strict `/refresh`, which rejects invalid credentials with 401. The shared response handling preserves version checks, account-change protection, logout invalidation, request protection, cookie flags and the existing single-retry flow. No application layers or dependencies were added.

Local verification passed: 18 backend unit tests, 13 PostgreSQL/API integration cases, 92 Jasmine tests, frontend lint/architecture/styles/format/strict TypeScript/build, and dotnet format verification. Frontend coverage was 93.97% statements, 90.35% branches, 93.39% functions and 97.40% lines. Rebuilt Compose services became healthy, and 11 Cucumber scenarios / 37 steps passed. The session scenarios check anonymous and stale-cookie startup without failed authentication requests or console errors, valid restoration after reload, logout and a subsequent login, and concurrent tabs. Renewal verification removes the bearer header from one task request so the actual API rejects it; the browser then renews through the actual refresh endpoint and retries successfully. [Regression and verification logs](docs/genai/session-restoration-verification.txt).

Deployment was ordered: API commit fa6593f became healthy before frontend commit 71c3387 was published. The same 11 scenarios / 37 steps then passed against the public Railway URL, including the actual renewal request, cookie rotation, reload, logout and concurrent-tab checks. Direct HTTP checks verified anonymous restoration returns 204 with no-store while strict refresh still rejects absent credentials with 401. The integrated browser independently verified anonymous entry, login, reload and logout against both local Compose and Railway, with empty error-console results. No dependency, feature layout, route organization, language file or database schema was changed. The [verification workflow for the deployed change](https://github.com/jorgelo920708/tasklane/actions/runs/47857282925) records the hosted CI result.

## Template controller removal

The user subsequently identified WeatherForecastController.cs in a screenshot and explicitly requested deleting it. This supersedes the earlier preservation instruction for that file. The unused controller was removed, the sample HTTP request now targets /api/health, and the obsolete architecture note about the weather endpoint was removed. Local verification passed all 18 backend unit tests and 13 PostgreSQL/API integration cases. The rebuilt API became healthy; OpenAPI no longer lists a weather route and still exposes the task and session-restoration routes. No frontend or application architecture changes were needed.
