# TaskLane architecture

## Scope and exercise interpretation
TaskLane is a personal task manager. The exercise requires a C# API, persistent CRUD, authentication, separated concerns, frontend, tests, and GenAI evidence. Our decisions are a Clean Architecture monolith, PostgreSQL/Npgsql with explicit ADO.NET, Angular standalone components, NgRx, HTTP-only cookies, and local Docker Compose. No runtime AI subscription or API key is required.

The phrase “a second API” does not clarify whether two executable applications are expected. TaskLane exposes separate `/api/accounts` and `/api/tasks` areas in one ASP.NET Core application. This is our assumption, not a Ballast Lane clarification.

## Dependency direction

```mermaid
flowchart LR
  UI[Angular pages] --> Facades --> Store[NgRx actions and state]
  Store --> Effects --> HTTP[HTTP services]
  HTTP --> API[TaskLane.Api]
  API --> Application[TaskLane.Application]
  Application --> Domain[TaskLane.Domain]
  API --> Infrastructure[TaskLane.Infrastructure]
  Infrastructure --> Application
  Infrastructure --> PostgreSQL
```

Domain holds the task entity and pure task rules. Application owns use cases, account validation, password and repository interfaces. Infrastructure provides password hashing, concrete repositories, SQL mapping, migrations and seed preparation. API owns HTTP contracts, cookie identity, request protection, ProblemDetails, health, and composition. Each task query and mutation includes the authenticated owner. A foreign identifier produces 404; client userId fields have no authority.

The generated weather files remain in place per the user's instruction following a rejected deletion. They are an unrelated public template endpoint. The infrastructure template Class1 remains harmless and unused.

## Frontend
Features are organized under `src/app/features/authentication` and `features/tasks`; feature-local models, services, providers and routes live at their feature root. `core` provides generic request/error utilities and centralized `dependencyNames`. `shared` is reserved for shared presentation code and has no business-feature dependency. `layouts` provides the application header and outlet.

All components use OnPush, standalone imports, external HTML/SCSS, and colocated specs. Pages use facades. Facades select state and dispatch actions; effects coordinate HTTP through feature services. Reducers are immutable and selectors query state. NgRx state is not duplicated into subjects or signals. Component-local forms, filters and deletion confirmation are transient UI state.

Dependencies use constructor injection with explicit `@Inject()`, readonly fields, framework class tokens, or centralized string identifiers. Project-owned `inject()` calls, custom InjectionToken objects and repeated raw service names are prohibited. TypeScript names use descriptive camelCase, class/type names PascalCase, files kebab-case, and observable fields end in `$`. `useDefineForClassFields: false` supports constructor property initialization before field initializers in this explicit constructor-injection style.

Store and effects are registered once at root; feature services/facades have root composition providers to prevent duplicate stateful instances. Routes load feature routes/pages lazily. The authentication guard restores the cookie session before permitting task routes. The interceptor adds a request-protection header only to local API URLs. Logout clears task state; in-flight task HTTP requests are canceled when logout begins.

List effects use 200 ms scheduler-injected debounce and switchMap to replace obsolete searches. Detail requests use switchMap. Mutations use exhaustMap to prevent duplicate clicks while one request is pending. Each inner HTTP observable catches failures, so an error does not terminate future actions. Forms use AsyncPipe and receive the selected task through inputs. Task-list presentation subscribes to mutation-success feedback to close its dialog, with takeUntilDestroyed and explicit change-detection marking.

## Security and sessions
ASP.NET Core cookie authentication protects a user identifier in an HTTP-only, SameSite=Strict cookie. Sessions expire after eight hours without sliding renewal. Logout deletes the browser cookie; there is no session-revocation table or multi-device logout. PasswordHasher uses ASP.NET Core Identity's salted PBKDF2 implementation. Hashes are never included in responses. Emails are trimmed and lowercased invariantly before storage and uniqueness checks; ASCII and international-email acceptance follows .NET MailAddress parsing.

Unsafe methods require `X-TaskLane-Request: 1`. This non-simple header, same-origin frontend routing, no enabled CORS policy, and SameSite cookies prevent ordinary browser cross-site form requests. The API still requires authentication and owner checks independently. Local Compose uses HTTP on loopback. The Railway demonstration terminates HTTPS at its edge and sets Authentication:RequireSecureCookie to require Secure cookies even on the internal HTTP hop. Railway stores generated database credentials in service variables, uses private service connections, and persists session keys in a separate volume. The runtime drops to the app user after initializing root-owned volume permissions. Local Compose database credentials are not reused. Encrypted key-ring storage and further production hardening remain outside the demonstration's scope. See docs/railway.md.

## Calendar dates and task rules
Title is trimmed and must contain 1–200 characters. Description is optional and at most 2,000 characters. Status is pending, inProgress or completed; creation always starts pending, and completed tasks can reopen. Due dates are required calendar dates. PostgreSQL stores `date`, C# uses DateOnly, the external JSON field is `due_date`, and the frontend service maps it explicitly to string `dueDate`. No JavaScript Date conversion is used. Past dates are allowed. Overdue is derived against the current UTC calendar date when the API returns the task and excludes completed tasks. Due today is not overdue. Refresh retrieves a new overdue calculation after midnight UTC.

Deletion is permanent and requires the UI's confirmation panel; Cancel dispatches no deletion. Concurrent edits use last-write-wins; optimistic concurrency/versioning is outside this exercise.

## Database startup and persistence
Compose waits for PostgreSQL readiness. Before binding HTTP, API preparation connects to the maintenance database, ensures the configured database exists, opens a transaction, acquires an advisory migration lock, creates `schema_migrations`, applies pending ordered embedded SQL resources, and records their versions. Users, tasks, unique normalized email, foreign keys, status/title/length constraints, and owner/due indexes are created in migration 001. Migration scripts are append-only after application; the runner does not provide rollback or checksum verification.

Demo mode is explicitly enabled in Compose and disabled in appsettings. The seed inserts each user only if absent. Initial tasks are inserted in the same transaction only for a newly inserted demo user. Repeated startup neither duplicates records nor restores deleted tasks nor overwrites edits. The singleton NpgsqlDataSource owns the connection pool; scoped repositories use short-lived disposable commands/readers and asynchronous methods with propagated CancellationToken. Inserts/updates are parameterized; the only interpolated query column is chosen internally from fixed id/email methods.

Each evaluator creates a separate local PostgreSQL database. Git stores application/migration/seed definitions. Actual records live in Compose's named `tasklane_database` volume. The key ring lives in a separate named volume so normal container recreation preserves sessions. The browser talks only to nginx and the API, never directly to PostgreSQL. API uses `Host=postgres` inside Compose.

## UI and quality
The UI uses the TaskLane TL monogram, system fonts, a neutral background and one blue accent. The authentication page has a split brand/form layout on desktop and a compact stacked layout on smaller screens. The task workspace uses a semantic table with scoped headers and compact mobile cards. Task list/detail/form and account forms provide loading, empty, success, validation and retry states. Controls have labels, semantic elements, visible focus, and a skip link. Create, edit, details, and deletion confirmation use a shared native dialog rather than separate task pages. The dialog makes the background inert, contains Tab/Shift+Tab within its controls, supports Escape and close/cancel actions, and restores focus when closed. Dismissal is blocked during a mutation. A failed mutation keeps the form open for correction/retry; success closes it and refreshes the current list filter. Responsive wrapping supports narrow screens. SCSS uses BEM and shared CSS custom properties.

Task completion uses a native checkbox whose checked state reflects server-confirmed store data. The title opens details. A named native details/summary disclosure groups Edit/Delete controls, closes with Escape or an outside click, and restores focus before opening a dialog. Only one disclosure stays open at a time. Missing descriptions are omitted. Due dates are formatted directly from calendar strings without creating JavaScript Date objects. Search remains debounced and automatic, with a combined reset action; existing rows remain visible with aria-busy during refresh. Reusable checkbox, status and disclosure styles live in the shared controls stylesheet.

ESLint includes Angular, NgRx and RxJS rules; a script checks component companion files, core/shared import boundaries and component/facade HTTP boundaries. Stylelint checks SCSS/BEM. TypeScript and templates are strict. Prettier, EditorConfig, Husky/lint-staged and Commitlint support consistent contributions. Cross-feature public import boundaries, circular dependencies, naming quality, string-token use and server owner predicates still require review; we do not claim automatic enforcement of every architecture rule. C# build enables analyzers and treats warnings as errors; dotnet format verifies formatting.

Jasmine/Karma, Angular TestBed, MockStore, MockActions, HttpTestingController and spies cover presentation/state/HTTP behavior. TestScheduler uses schedule/flush and ordinary observables for debounce timing, cancellation and recovery; no marbles are used. xUnit unit tests cover rules/use cases; Testcontainers runs a real PostgreSQL database for API/persistence tests. Cucumber.js runs independent Gherkin scenarios with TypeScript World/hooks and Playwright page objects. Coverage gates are 85% statements/lines/functions and 80% branches. Full audit limitations are recorded in docs/dependency-audit.md.
