# TaskLane — Technical Decisions and Thought Process

## Problem and scope

The objective was to deliver a small, complete web application that demonstrates persistent CRUD, user authentication, separation of concerns, and testability. I chose personal task management because it provides a clear business scenario and aligns naturally with the task API requested in the GenAI exercise.

**User story:** As a registered user, I want to organize my tasks, set due dates, and update their status so that I can track what remains to be completed.

The scope is deliberately limited to personal tasks, account management, search, and status filtering. The main priorities are correctness, ownership, maintainability, and a straightforward evaluation experience rather than a large feature set.

## Technical decisions and rationale

| Decision | Rationale and trade-off |
| --- | --- |
| ASP.NET Core and Clean Architecture | Separate HTTP handling, application use cases, domain rules, and persistence. Business logic can be tested independently of the web framework and database. |
| A single backend deployment | The domain is small and does not justify distributed-system complexity. Accounts and tasks have separate controllers and API routes. |
| PostgreSQL with Npgsql and ADO.NET | The data is relational, with a clear ownership relationship and integrity constraints. Explicit, parameterized SQL meets the exercise restrictions without Entity Framework, Dapper, or a mediator library. The trade-off is maintaining SQL and result mapping directly. |
| Angular, NgRx, RxJS, and facades | Feature-based organization, predictable state transitions, and a clear separation between presentation and asynchronous operations. NgRx adds some ceremony for a small application, but makes authentication, task state, request cancellation, and error handling explicit and testable. |
| Constructor-based dependency injection | Dependencies are visible and replaceable in tests. Angular uses centralized string identifiers for application dependencies as an explicit naming convention; these require consistent registration because they are not type-safe tokens. |
| Cookie authentication | For a same-origin SPA, an HTTP-only session cookie avoids exposing a bearer token to application JavaScript. Ownership remains enforced on the server, and unsafe requests require a request-protection header. |
| Docker Compose | A reviewer can start the application and its own PostgreSQL database without separately installing the application runtimes. Versioned migrations and idempotent demo data make startup reproducible. |

The exercise refers to a second API for account operations. I interpreted this as separate `/api/accounts` and `/api/tasks` API areas within one executable, rather than two independently hosted applications. This interpretation has not been confirmed by Ballast Lane.

See [ARCHITECTURE.md](../ARCHITECTURE.md) for the dependency structure and implementation details.

## Business rules and security

Task ownership is the most important business boundary. The API derives the owner from the authenticated identity, and the repository includes that owner in every task query and mutation. Changing a task identifier or supplying another user ID must not grant access to another account's records.

Titles are trimmed and validated, descriptions have a length limit, and task status is restricted to pending, in progress, or completed. Due dates represent calendar dates rather than timestamps. Using C# `DateOnly` and PostgreSQL `date` avoids accidental timezone shifts. Overdue is calculated from the UTC calendar date and task status rather than stored as another status that could become inconsistent.

Database constraints complement server-side validation, including unique normalized email addresses, valid task values, and foreign-key relationships. Passwords are hashed using ASP.NET Core Identity's password hasher. The frontend provides validation feedback, but it is not treated as a security boundary.

## User experience

The interface prioritizes a simple task list, readable dates and statuses, and direct task actions. Creation, editing, details, and deletion confirmation use dialogs so that the user can remain in the task workspace. Loading, empty, validation, and error states are part of the interaction rather than an afterthought. The layout adapts to narrow screens and supports keyboard interaction.

## Development and verification

The implementation began with task rules and application-service tests, then expanded to authentication, persistence, the HTTP API, and the frontend. The initial red/green test sequence is recorded; subsequent features were validated with unit, regression, integration, and end-to-end tests rather than claiming an exclusively test-first process.

| Verification | Recorded result |
| --- | --- |
| xUnit backend unit tests | 15 passed |
| API and PostgreSQL integration tests | 5 passed |
| Jasmine frontend tests | 69 passed |
| Cucumber and Playwright E2E | 7 scenarios passed |

Real PostgreSQL integration tests were used to verify SQL behavior, constraints, authentication, and user isolation. End-to-end scenarios exercise the actual UI and API, while the database lifecycle checks verify that records survive restart and that repeated initialization preserves existing data.

GenAI assisted implementation under explicit requirements and architectural constraints. The prompt, representative code, validation, and observed corrections are documented separately in [GENAI.md](../GENAI.md). Detailed test evidence is linked from that document, and reproducible setup and verification commands are provided in the [README](../README.md).

## Scope limitations

Production features such as password recovery, login abuse controls, pagination, distributed session revocation, and concurrent edit protection remain outside the exercise scope. The recorded development-dependency audit also contains unresolved findings; these are documented in the [dependency audit](dependency-audit.md). These limitations are explicit so the demonstration is not presented as a production-ready service.
