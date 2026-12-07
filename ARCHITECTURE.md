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
| JWT Bearer and rotating refresh tokens | Short-lived signed access tokens authenticate the API; a persistent session supports immediate revocation and secure refresh. |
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

```text
TaskLane.Api/             Controllers, Dtos, Authentication, OpenApi
TaskLane.Application/     Interfaces, Services, Models, Exceptions
TaskLane.Domain/          Entities, Rules
TaskLane.Infrastructure/  Repositories, Services, Persistence, Migrations
```

Each application type has its own named C# file. The folder structure separates responsibilities; project-level namespaces preserve existing type identities.

| Layer | Responsibility |
| --- | --- |
| API | HTTP contracts, controllers, authentication, ProblemDetails and dependency registration. |
| Application | Use cases, validation and repository/password service interfaces. |
| Domain | Entities and business rules. |
| Infrastructure | Npgsql repositories, SQL mapping, migrations, seed data and password hashing. |

The REST API exposes generated OpenAPI documentation and a self-hosted Swagger UI in the demo environment. Swagger uses the same-origin API, supports JWT Bearer authorization and adds the required request-protection header without persisting tokens.

Database operations use `async`/`await`, `CancellationToken`, parameterized SQL and disposable commands/readers. A singleton `NpgsqlDataSource` manages the connection pool. Repositories are scoped; concrete implementations are registered in the API composition root.

## Frontend

UI copy is centralized in `frontend/src/app/core/languages/en.json`, with reusable `common` keys and feature-specific sections. A pure translation pipe resolves nested keys and named parameters; English is the bundled language. Additional locale dictionaries can be integrated through the same lookup without rewriting templates. Server messages and user-entered content remain data, not translation keys.

Features are organized under `core/`, `shared/`, `layouts/` and `features/`. Core separates dependency names, interceptors, session services, models and utilities. Both authentication and tasks organize NgRx actions, effects, reducers, selectors and state into separate files. Each feature has one facade, one HTTP service and one NgRx store, with models, guards and provider configuration at the feature root. Standalone components use OnPush, Reactive Forms and colocated tests. The task list renders its table directly and coordinates filters and dialogs; the shared task facade dispatches task operations, including completion and reopening. The session service and interceptor use named methods for refresh and retry.

```mermaid
flowchart LR
    Component --> Facade --> Actions
    Actions --> Effects --> Service[HTTP service] --> API
    Effects -->|Success or failure| Actions
    Actions --> Reducer --> Store --> Selectors --> Facade
    Facade -->|Observable + AsyncPipe| Component
```

- Facades expose Observables and dispatch actions; services handle HTTP. Reducers update state immutably and selectors derive view data.
- RxJS `timer` (200 ms) and `switchMap` handle search; `exhaustMap` prevents simultaneous duplicate mutations. Inner `catchError` preserves effects after failures, and logout cancels in-flight task requests.
- Constructor injection uses explicit `@Inject()` and centralized `dependencyNames` strings. Identifiers use descriptive camelCase; Observables end in `$`.
- All application routes are defined in `app.routes.ts`. Lazy-loaded components, guards and a request interceptor support navigation, session restoration and consistent API requests.

A shared pure `CalendarDatePipe` formats calendar dates consistently in the task list and detail without time-zone conversion.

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

At startup, the API waits for PostgreSQL, ensures the database exists and applies versioned SQL migrations in a transaction with an advisory lock. Applied versions are recorded in `schema_migrations`. Demo seeding inserts accounts and tasks only when a demo account is first created, so restarts preserve edits and deletions. Docker volumes store database records and the demo JWT signing key.

## Authentication and Authorization

Login and registration return a 15-minute HS256 JWT and an account profile. The API verifies signature, issuer, audience, expiration, subject and session ID. An indexed PostgreSQL lookup confirms that the session is active on each protected request. Passwords use salted PBKDF2; unknown accounts also perform a password verification to reduce timing differences.

- **Access token:** held in memory, not NgRx or browser storage. The interceptor sends it only to relative API URLs.
- **Refresh token:** a random 256-bit value delivered in an HttpOnly, SameSite=Strict cookie scoped to `/api/accounts`. Secure is required except for local HTTP Compose. PostgreSQL stores only SHA-256 hashes. Sessions expire after seven days, without extending the absolute expiry.
- **Rotation:** refresh consumes the old token and creates a replacement in one transaction. A reused token revokes the session. Logout revokes the session and clears the cookie, even when the access token has expired.
- **Initial restoration:** the existing account controller exposes POST `/api/accounts/restore` for browser startup. It uses the same session service, rotation and replay protection as renewal. A valid session returns credentials (200); an absent or invalid session clears the cookie and returns no content (204). Strict `/refresh` continues returning 401 for invalid credentials. Both endpoints retain request protection, rate limits and no-store responses.
- **Angular:** RxJS shares a single refresh request and retries a rejected request once. The browser's Web Locks API serializes cookie changes across tabs where supported. Account changes cannot silently retry an earlier account's requests.
- **Login limits:** ten attempts per normalized email per five minutes in PostgreSQL, plus per-instance endpoint limits. No client-supplied forwarding headers are trusted.

The server derives ownership from the validated subject. Foreign task identifiers return 404. Unsafe requests require `X-TaskLane-Request: 1`; same-origin routing and no CORS policy prevent ordinary cross-site writes. Credential responses are not cacheable. CSP restricts scripts to the application origin. In-memory storage and HttpOnly cookies reduce token theft risks but do not make an XSS compromise harmless.

The use case lives in Application, session and throttle interfaces are implemented with parameterized SQL in Infrastructure, and API code owns JWT signing, cookie transport and middleware.

## Deployment

| Environment | Configuration |
| --- | --- |
| Local | Docker Compose runs Nginx/Angular, ASP.NET Core and PostgreSQL 17.7. Only the frontend is exposed on loopback port 8080. |
| Railway | Public HTTPS frontend, private API and PostgreSQL 18 services, with separate persistent database and key volumes. |

Nginx forwards `/api`, `/openapi` and `/swagger` to the backend; the browser never connects to PostgreSQL. The API uses `Host=postgres` locally and Railway-managed credentials in the hosted environment. Both environments use the same migrations and seed logic.

Railway uses `API_UPSTREAM` for the private API hostname, with dynamic DNS resolution for redeployments. Both environments persist a cryptographically random demo signing key in the mounted `/keys` directory. The API reads `Authentication__JwtKeyDirectory` (or the existing deployment's `DataProtection__KeyDirectory` during migration). For a non-demo deployment, provide a base64-encoded signing secret of at least 256 bits via `Authentication__JwtSigningKey`; multiple API replicas must use the same secret. No signing key is committed. Database credentials are supplied through Railway service variable references. Both application services use `/api/health`. The API drops root privileges after preparing the mounted key directory.

## Testing and Quality

The initial domain and application-service tests followed a red/green sequence. Later features were verified through regression, integration and end-to-end tests. The entire implementation is not claimed to have been developed exclusively test-first.

xUnit covers rules and use cases; Testcontainers verifies real PostgreSQL and API behavior. Jasmine and Angular TestBed cover frontend behavior, with RxJS TestScheduler using `schedule()` and `flush()` rather than marbles. Cucumber and Playwright exercise real user journeys. ESLint, Stylelint, Prettier, strict TypeScript and .NET analyzers run through CI.

See [README.md](README.md) for execution and test commands and [GENAI.md](GENAI.md) for actual results, prompts, code and corrections.

## Known Limitations

- Accounts and tasks share one API host, as explained above.
- Production features such as password recovery, email verification, signing-key rotation, encrypted key storage, distributed global rate limiting, pagination and optimistic concurrency remain outside scope. Expired session and throttle records are cleaned at startup; a long-running production deployment needs periodic cleanup. Database-backed revocation adds a read per protected request and needs load testing. The application has not been load-tested at production scale.
- The migration runner does not implement rollback or checksum verification. An unused template weather endpoint remains unrelated to the application's functionality.
- Development-tooling advisories remain unresolved; see the [dependency audit](docs/dependency-audit.md).

This architecture favors a focused, reviewable implementation over additional infrastructure or abstractions that the exercise does not require.
