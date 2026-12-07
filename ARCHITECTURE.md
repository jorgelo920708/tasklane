# TaskLane — Architecture and Technical Decisions

## Purpose

**User story:** As a registered user, I want to organize my tasks, set due dates and update their status so that I can track what remains to be completed.

I chose personal task management because it covers persistent CRUD, authentication, validation and data ownership without introducing unrelated business complexity. The scope also matches the task API requested in the GenAI exercise.

## Technical Decisions

| Decision | Rationale |
| --- | --- |
| Clean Architecture | Keep business rules independent of HTTP and database implementation details. |
| Single ASP.NET Core backend | The scope does not justify microservices or distributed-system complexity. |
| PostgreSQL and Npgsql | Relational constraints protect data integrity; parameterized SQL meets the no-ORM requirement. The trade-off is maintaining SQL and mapping explicitly. |
| Angular, NgRx and RxJS | Predictable shared state, explicit asynchronous behavior and testable feature boundaries, at the cost of some additional structure. |
| Constructor injection | Makes dependencies visible and replaceable during testing. Centralized string identifiers in Angular follow a consistent convention but are not type-safe tokens. |
| Cookie authentication | Suits a same-origin SPA without exposing session tokens to application JavaScript. |
| Docker Compose | Gives each reviewer a reproducible, independent application and database. |

The exercise refers to a second API. TaskLane separates `/api/accounts` and `/api/tasks` into distinct controllers within one backend executable. This interpretation, rather than two independently hosted APIs, has not been confirmed by Ballast Lane.

## Backend

```mermaid
flowchart TD
    API[TaskLane.Api] --> APP[TaskLane.Application]
    API --> INFRA[TaskLane.Infrastructure]
    INFRA --> APP
    APP --> DOMAIN[TaskLane.Domain]
```

The arrows represent project references. Infrastructure implements interfaces defined by Application; Domain has no external project or package dependencies.

| Layer | Responsibility |
| --- | --- |
| API | HTTP contracts, controllers, authentication, ProblemDetails and dependency registration. |
| Application | Use cases, validation and repository/password service interfaces. |
| Domain | Entities and business rules. |
| Infrastructure | Npgsql repositories, SQL mapping, migrations, seed data and password hashing. |

Database operations use `async`/`await`, `CancellationToken`, parameterized SQL and disposable commands/readers. A singleton `NpgsqlDataSource` manages the connection pool. Repositories are scoped; concrete implementations are registered in the API composition root.

## Frontend

Features are organized under `core/`, `shared/`, `layouts/` and `features/`. Authentication and tasks each contain their own components, services, providers, routes and relevant state. Standalone components use OnPush, Reactive Forms, separate HTML/SCSS files, descriptive names and colocated Jasmine specs.

```mermaid
flowchart LR
    Component --> Facade --> Actions
    Actions --> Effects --> Service[HTTP service] --> API
    Effects -->|Success or failure| Actions
    Actions --> Reducer --> Store --> Selectors --> Facade
    Facade -->|Observable + AsyncPipe| Component
```

- Facades expose Observables and dispatch actions; services handle HTTP. Reducers update state immutably and selectors derive view data.
- RxJS `debounceTime` (200 ms) and `switchMap` handle search; `exhaustMap` prevents simultaneous duplicate mutations. Inner `catchError` preserves effects after failures, and logout cancels in-flight task requests.
- Constructor injection uses explicit `@Inject()` and centralized `dependencyNames` strings. Identifiers use descriptive camelCase; Observables end in `$`.
- Lazy routes, guards and a request interceptor support navigation, session restoration and consistent API requests.

The UI uses a responsive task list with dialogs for creation, editing, details and deletion confirmation. Keyboard focus, validation, loading and error states are handled. Mutations refresh the current list, and unsuccessful operations leave forms open for correction.

## Data and Business Rules

PostgreSQL stores users and tasks with UUID primary keys and a foreign-key ownership relationship. Unique normalized emails and database constraints complement server-side validation.

| Rule | Implementation |
| --- | --- |
| Task title | Trimmed, 1–200 characters. |
| Description | Optional, maximum 2,000 characters. |
| Status | `pending`, `inProgress`, `completed`; new tasks start pending and completed tasks can reopen. |
| Due date | Required calendar date; `DateOnly` in C#, `date` in PostgreSQL and a string in Angular, exposed as `due_date` in JSON. Past dates are valid. |
| Overdue | Derived using the current UTC date and completion status; not stored separately. |
| Delete | Permanent; the UI requires confirmation. |

At startup, the API waits for PostgreSQL, ensures the database exists and applies versioned SQL migrations in a transaction with an advisory lock. Applied versions are recorded in `schema_migrations`. Demo seeding inserts accounts and tasks only when a demo account is first created, so restarts preserve edits and deletions. Docker volumes store database records and session keys.

## Authentication and Authorization

ASP.NET Core cookie authentication uses HttpOnly, SameSite=Strict cookies, with Secure cookies in the hosted HTTPS environment. Sessions expire after eight hours. Passwords use ASP.NET Core Identity's salted PBKDF2 password hasher and are never returned by the API.

The owner comes from the authenticated identity, not a client-supplied user ID. All task queries and mutations are owner-scoped; foreign task identifiers return 404 and unauthenticated task requests return 401. Unsafe requests require `X-TaskLane-Request: 1`; same-origin routing and no enabled CORS policy complement SameSite cookies in preventing ordinary cross-site browser writes.

## Deployment

| Environment | Configuration |
| --- | --- |
| Local | Docker Compose runs Nginx/Angular, ASP.NET Core and PostgreSQL 17.7. Only the frontend is exposed on loopback port 8080. |
| Railway | Public HTTPS frontend, private API and PostgreSQL 18 services, with separate persistent database and key volumes. |

Nginx forwards `/api` and `/openapi` to the backend; the browser never connects to PostgreSQL. The API uses `Host=postgres` locally and Railway-managed credentials in the hosted environment. Both environments use the same migrations and seed logic.

Railway uses `API_UPSTREAM` for the private API hostname, with dynamic DNS resolution for redeployments. The API sets `Authentication__RequireSecureCookie=true`, `DataProtection__KeyDirectory=/keys`, and receives `ConnectionStrings__Database` through Railway service variable references. Demo mode is explicitly enabled for the demonstration. Both application services use `/api/health`; session keys persist across redeployments. The API drops root privileges after preparing the mounted key directory.

## Testing and Quality

The initial domain and application-service tests followed a red/green sequence. Later features were verified through regression, integration and end-to-end tests. The entire implementation is not claimed to have been developed exclusively test-first.

xUnit covers rules and use cases; Testcontainers verifies real PostgreSQL and API behavior. Jasmine and Angular TestBed cover frontend behavior, with RxJS TestScheduler using `schedule()` and `flush()` rather than marbles. Cucumber and Playwright exercise real user journeys. ESLint, Stylelint, Prettier, strict TypeScript and .NET analyzers run through CI.

See [README.md](README.md) for execution and test commands and [GENAI.md](GENAI.md) for actual results, prompts, code and corrections.

## Known Limitations

- Accounts and tasks share one API host, as explained above.
- Production hardening such as login abuse controls, password recovery, email verification, distributed session revocation, encrypted key storage, pagination and optimistic concurrency is outside the demonstration scope.
- The migration runner does not implement rollback or checksum verification. An unused template weather endpoint remains unrelated to the application's functionality.
- Development-tooling advisories remain unresolved; see the [dependency audit](docs/dependency-audit.md).

This architecture favors a focused, reviewable implementation over additional infrastructure or abstractions that the exercise does not require.
