# TaskLane

A personal task manager built for the Ballast Lane .NET technical exercise. Users can register, sign in, create, view, edit, complete, reopen and delete their own tasks, with search, status filtering and a responsive interface.

## Live Demo

**[Open TaskLane](https://frontend-production-4a07625f.up.railway.app)** · [Swagger UI](https://frontend-production-4a07625f.up.railway.app/swagger)

| Email | Password |
| --- | --- |
| `alex@tasklane.local` | `TaskLane!2026` |
| `sam@tasklane.local` | `TaskLane!2026` |

The demo accounts contain different tasks. Register a new account to start with an empty task list. The hosted demo uses an independent database and shared demonstration accounts.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Angular 21, TypeScript 5.9, NgRx 21, RxJS 7, SCSS |
| Backend | .NET 10, ASP.NET Core Web API, JWT Bearer, Clean Architecture |
| Database | PostgreSQL 17.7 (local), Npgsql 10, ADO.NET |
| Testing | xUnit, Testcontainers, Jasmine, RxJS TestScheduler, Cucumber, Playwright |
| Infrastructure | Docker Compose, Nginx, Railway, GitHub Actions |

No Entity Framework, Dapper, Mediator or MediatR is used.

## Getting Started

Requirements: Git, Docker and Docker Compose. An internet connection is needed for the initial image and dependency downloads. No separate installation of Node.js, .NET or PostgreSQL is needed to run the application with Docker.

```bash
git clone https://github.com/jorgelo920708/tasklane.git
cd tasklane
docker compose up --build
```

Once the services are healthy, open **[http://localhost:8080](http://localhost:8080)** and use the demo credentials above.

The database schema and demo records are initialized automatically. Each local installation has its own database. `docker compose down` stops the application without deleting records; `docker compose down --volumes` deliberately deletes local records and sessions.

API documentation: [Swagger UI](http://localhost:8080/swagger) · [OpenAPI](http://localhost:8080/openapi/v1.json) · [Health check](http://localhost:8080/api/health). Account and task routes are under `/api/accounts` and `/api/tasks`. Login and registration return an `accessToken`. Send `Authorization: Bearer <token>` on protected requests; unsafe API requests also require `X-TaskLane-Request: 1`. Access tokens expire after 15 minutes; a rotating HttpOnly refresh cookie restores the session for up to seven days. Logout revokes the session. In Swagger, execute login or register, copy `accessToken`, click **Authorize**, and paste the token. Swagger adds the request-protection header automatically.

Browser startup uses POST `/api/accounts/restore`: a valid refresh cookie rotates and returns credentials (200), while a missing, expired or invalid session returns an empty anonymous result (204) and clears the cookie. This avoids a failed authentication request on an ordinary anonymous visit. POST `/api/accounts/refresh` remains strict and returns 401 for invalid credentials during active renewal. Logout uses POST `/api/accounts/logout`. Both restoration and renewal keep access tokens in memory and serialize cookie changes through the existing session lock.

## Running Tests

Backend (from the repository root, with .NET SDK 10.0.404 and Docker running):

```bash
dotnet restore TaskLane.sln --locked-mode
dotnet build TaskLane.sln --no-restore --configuration Release
dotnet format TaskLane.sln --no-restore --verify-no-changes
dotnet test TaskLane.sln --no-restore
```

Frontend (Node 24.15.0, npm 11.12.1; keep the Compose application running for E2E):

```bash
cd frontend
npm ci
npx playwright install chromium
npm run validate
npm run test:e2e
```

`validate` runs lint, style, formatting, type, coverage and production build checks. On Linux, install Chromium using `npx playwright install --with-deps chromium`. Set `TASKLANE_URL` to test a different application URL. On Colima, configure `DOCKER_HOST` and `TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock` if needed.

Optional persistence check (Python 3, from the repository root, with Compose running): `python3 scripts/verify-lifecycle.py`. This creates and retains a dedicated verification record.

Verification: 18 backend unit tests, 9 PostgreSQL/API integration tests, 87 Jasmine tests and 9 Cucumber scenarios passed. Frontend line coverage was 97.21%. See [CI results](https://github.com/jorgelo920708/tasklane/actions/runs/47850049950) and [GENAI.md](GENAI.md).

## Documentation

- [Architecture and Technical Decisions](ARCHITECTURE.md) — design rationale, application layers, security, persistence and deployment.
- [GenAI Assessment](GENAI.md) — prompt, representative code, validation and corrections.

## Known Limitations

The second API requirement is interpreted as separate accounts and tasks API areas within a single backend. Production hardening and unresolved development-tooling advisories are documented in the [architecture](ARCHITECTURE.md) and [dependency audit](docs/dependency-audit.md).
