# TaskLane

TaskLane is a focused personal task manager for the Ballast Lane .NET technical interview exercise. As a registered user, organize tasks, set due dates, and update their status to track what remains to complete.

Implemented: registration/login/logout, authenticated profile, owner-scoped task list/details/create/edit/delete, completion and reopening, title search, status filtering, validation, loading/empty/error/success states, and a responsive Angular interface. Task creation, editing, details, and deletion confirmation open in accessible modals while the task list stays in place.

The task table groups titles, status and readable due dates into compact rows. Use the checkbox to complete/reopen a task, its title to inspect details, and the three-dot actions to edit or delete. Search filters automatically; Clear filters resets search and status. On narrow screens, rows stack into compact cards.

[GenAI development evidence](GENAI.md) · [Architecture](ARCHITECTURE.md) · [Technical decisions and thought process](docs/presentation.md) · [Dependency audit](docs/dependency-audit.md)

Hosted demonstration: **https://frontend-production-4a07625f.up.railway.app**. It uses its own Railway database; local records are not uploaded. The demo accounts below are shared on the hosted instance. [Railway deployment configuration](docs/railway.md).

## Run with Docker

Prerequisites: Git, Docker Engine/Desktop or a running compatible Docker runtime, and Docker Compose. Initial setup needs internet for images and packages. No local Node, .NET, PostgreSQL, AI subscription, or API key is needed in this mode.

From the project root:

```sh
docker compose up --build
```

Wait for the database/API health checks. Open **http://localhost:8080**. Health: http://localhost:8080/api/health. OpenAPI JSON documentation: http://localhost:8080/openapi/v1.json. Task and account endpoints are under `/api/tasks` and `/api/accounts`.

| Demonstration email | Password |
| --- | --- |
| alex@tasklane.local | TaskLane!2026 |
| sam@tasklane.local | TaskLane!2026 |

Both accounts have different tasks. Demo credentials and the Compose database password are for this independent local demonstration only. Register another account to start with an empty list.

Normal background startup and shutdown:

```sh
docker compose up --build --wait -d
docker compose down
```

`down` preserves the named volumes. The next `up` reuses the same records. Each developer/evaluator gets a database on their own computer, independent from Jorge's Mac and any hosted service. Git contains code, database configuration, migrations and seed definitions; PostgreSQL's named volume contains records created/edited through the application. A fresh checkout starts with the same schema and seed, not Jorge's later personal records.

**Intentional reset, permanently deleting local records and sessions:**

```sh
docker compose down --volumes
docker compose up --build
```

Reset is never part of ordinary startup. Do not remove volumes to fix routine application errors.

## Database startup

Compose starts PostgreSQL and waits for pg_isready. API startup explicitly ensures the tasklane database exists, applies pending versioned SQL migrations transactionally with an advisory lock, and records them in schema_migrations. An idempotent demo seed creates the two accounts and initial tasks only when each demo account is first inserted. It stores salted password hashes, does not duplicate tasks, and does not overwrite evaluator edits or restore deleted tasks. API requests are served only after preparation succeeds. Nginx routes browser API calls to the backend; backend connects through the PostgreSQL service name `postgres`.

Named volumes hold PostgreSQL data and cookie-protection keys. Runtime database files are not committed. Compose is local demonstration configuration; Demo:Enabled defaults to false in appsettings for other environments.

## Development and checks

Pinned tools: .NET SDK **10.0.404** (.NET 10 LTS), ASP.NET Core **10.0.15**, Npgsql **10.0.2**, PostgreSQL **17.7**, Node **24.15.0**, npm **11.12.1**, Angular **21.2.27**/CLI **21.2.32**, TypeScript **5.9.3**, NgRx **21.1.1**, RxJS **7.8.2**, Jasmine **6.0.1**/Karma **6.4.4**, Cucumber **12.9.0**, Playwright **1.65.2**. Exact frontend and NuGet dependencies are recorded in lockfiles. Angular's Node/TypeScript/RxJS compatibility and NgRx peer requirements were checked before installation. Registry manifests were checked for amd64 and arm64 support for the selected images; execution was verified on Apple Silicon, not an x86_64 host.

Backend, with Docker running for Testcontainers:

```sh
dotnet restore TaskLane.sln --locked-mode
dotnet build TaskLane.sln --no-restore --configuration Release
dotnet format TaskLane.sln --no-restore --verify-no-changes
dotnet test TaskLane.sln --no-restore
```

The build runs .NET analyzers with warnings treated as errors. Testcontainers owns an independent temporary PostgreSQL test container; it does not use or reset the Compose database. On Colima, export DOCKER_HOST to its actual socket and TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock if required by your installation.

Frontend:

```sh
cd frontend
npm ci
npx playwright install chromium
npm run lint
npm run lint:styles
npm run format:check
npm run typecheck
npm run test:unit
npm run test:coverage
npm run build
npm run validate
npm run test:e2e
```

E2E requires the Compose application already running. Set TASKLANE_URL to change its base URL. Karma uses the bundled Playwright Chromium, never an existing personal Chrome profile. On Linux, use `npx playwright install --with-deps chromium` for system dependencies. The coverage command enforces the requested targets. `validate` combines frontend lint, styles, formatting, type checks (including E2E TypeScript), coverage and production build. Husky installs contribution hooks through npm ci when Git is available. CI runs these checks plus backend tests and Cucumber.

Optional persistence verification (Python 3 and a running Compose application required):

```sh
python3 scripts/verify-lifecycle.py
```

This creates a clearly named test account/task and verifies it across restart and normal down/up. It preserves application records and leaves its verification record available for inspection.

## API and decisions

Public: POST accounts/register, POST accounts/login, GET api/health and GET openapi/v1.json. Authenticated: GET accounts/me, POST accounts/logout and all task routes. GET/POST `/api/tasks`; GET/PUT/DELETE `/api/tasks/{id}`. PUT updates content and status together. List accepts `search` and `status`. Unsafe requests require `X-TaskLane-Request: 1`; the Angular interceptor supplies it. No CORS policy permits cross-origin requests.

Title is trimmed, required and limited to 200 characters. Description is optional and limited to 2,000. Statuses: pending, inProgress, completed; creation starts pending. A due date is required; past dates are valid. JSON uses `due_date`, explicitly mapped to `dueDate` strings in Angular. Dates are preserved as calendar dates with no timezone conversion. Overdue means due_date precedes the current UTC date and status is not completed; it is derived, not stored. Due today is not overdue. Refresh recalculates overdue after UTC midnight. Deletion is permanent and requires UI confirmation.

The server determines ownership from ASP.NET Core's HTTP-only cookie identity, ignores client userId authority, and includes owner_id in every task operation. PasswordHasher stores salted PBKDF2 hashes. Emails are trimmed and lowercased invariantly and uniquely constrained. Sessions expire after eight hours; logout removes the current browser's cookie. Key persistence preserves sessions across normal container recreation.

The exercise's “second API” wording is ambiguous. We implement separate accounts/tasks API areas in one monolith; this interpretation has not been confirmed by Ballast Lane. Clean Architecture separates API, use cases, domain rules and Npgsql persistence without EF, Dapper or mediator libraries.

## Verification and limitations

Actual results and commands are recorded in GENAI.md. Local verification includes fresh Compose startup, repeated seed preparation, reload and restart persistence, owner isolation, API/PostgreSQL integration tests, Jasmine coverage, Cucumber flows, and desktop/narrow-screen browser review.

The full npm audit retains development-tooling findings (including tar); the production-only audit is clean. See the audit report and raw dependency paths. No force upgrade was used. Railway serves an exercise demonstration with HTTPS, a secure session cookie and independent persistent storage. Login abuse controls, distributed session revocation, pagination, optimistic edit concurrency, password reset, email verification and encrypted key-ring storage remain outside its implemented scope. The generated weather sample remains, per the user's instruction after deletion was rejected. The verification workflow runs on pushes and pull requests; its hosted results are available in [GitHub Actions](https://github.com/jorgelo920708/tasklane/actions).
