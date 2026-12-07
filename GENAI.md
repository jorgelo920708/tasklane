# GenAI development record — TaskLane

## Objective and authentic prompts
Use GenAI to develop a task-management API with title, description, status, due_date and an associated user, and critically review its correctness, security and integration. TaskLane itself does not invoke an AI model and needs no provider subscription or API key.

The tool used was Codex. The initial turn's exact model identifier was unavailable. The continuation environment identifies its model as **gpt-6.1-sol**. We do not infer a more specific initial model.

The actual API-generation prompt is the user's [complete original request](docs/genai/original-prompt.txt), beginning “Build and fully implement TaskLane, a full-stack application for the ‘Ballast Lane — .NET Technical Interview Exercise — V5’.” It explicitly specifies the API contract fields and PostgreSQL/Npgsql, registration/login, owner authorization and validation. This was a development prompt, not a runtime API prompt. The actual [continuation prompt](docs/genai/continuation-prompt.txt) asked to resume the existing checkpoint, preserve the rejected weather-sample deletion, complete the application, and verify it end to end. These files preserve the real supplied text rather than reconstructed prompts.

## Initial generated output and TDD evidence
The [checkpoint record](docs/genai/checkpoint-record.md) was created before implementation. It records the initial red/green runs: TaskRules tests first failed to compile because TaskRules did not exist, then seven tests passed; initial TaskService tests also failed before implementation, followed by nine passing tests. The retained [TaskRules source](backend/TaskLane.Domain/TaskRules.cs) is a representative sample of that initial generated implementation, subsequently formatted. There is no untouched initial-output snapshot or initial commit; we do not claim one exists.

Initial code example retained in the domain implementation:

```csharp
public static bool IsOverdue(DateOnly dueDate, string status, DateOnly today) => dueDate < today && status != "completed";
```

The continuation inspected source/dependencies/tests before adding to them. No Git metadata or project ARCHITECTURE.md existed at that checkpoint; Git was initialized without resetting existing files. The continuation implemented larger portions before adding their regression/integration tests. The whole project is not claimed to have been developed through an uninterrupted test-first process.

## Rejected action
Automatic approval review rejected the earlier command containing `rm -f` that attempted to remove generated weather files. Its stated reason was “rm -f style commands are not permitted. Use a safer approach”. The user then explicitly required keeping the samples and not retrying deletion using another command/tool. The files remain in place. No deletion workaround was attempted. Later formatting normalized line endings while preserving the files and their behavior. This limited rejection did not block authentication, persistence, task functionality or testing.

## Implementation and critical review

- **Architecture:** retained Angular 21/NgRx 21 and .NET 10 dependencies, completing the clean monolith rather than regenerating scaffolds. TaskItem moved to Domain. Application exposes explicit use cases and repository/password interfaces; infrastructure provides Npgsql and PasswordHasher. No EF, Dapper or mediator was introduced.
- **Persistence:** parameterized SQL with explicit mapping and owner predicates; versioned embedded migration, schema_migrations record, transaction/advisory lock and idempotent demo seed. Seeded tasks are inserted only when a demo user is newly created, preserving evaluator edits and deletions on later startups.
- **Authentication/authorization:** established ASP.NET Core cookie authentication and Identity PasswordHasher. The protected server identity supplies ownership; changing task IDs or submitting userId cannot grant access. Tests exercise foreign-owner read/update/delete failures, unauthenticated rejection, duplicate normalized email, wrong password, logout and profile behavior. Password hashes do not appear in API responses.
- **Validation/dates:** trim required titles, enforce title/description limits and the three statuses; creation defaults to pending. Calendar dates map from PostgreSQL date through DateOnly and due_date JSON to string dueDate without JavaScript Date conversion. UTC calendar date defines overdue; due today/completed cases are unit-tested. Leap-day preservation, missing/invalid dates and past-date behavior are tested in the API and browser flow.
- **Frontend:** external component templates/SCSS and colocated specs, OnPush, reactive forms, facades, NgRx and injected schedulers. Debounce/switchMap handles searches; exhaustMap prevents repeated mutation clicks. Inner catchError preserves effects after failures. In-flight task requests cancel on logout, and mutations refresh the current list filters.
- **API interpretation:** accounts/tasks are two API areas in one executable. The exercise's “second API” wording remains ambiguous; no claim of Ballast Lane confirmation is made.

## Actual problems and corrections

1. The first Angular application build failed on constructor-dependent field initialization and an unknown reducer-state type. Explicit constructor injection was preserved, TypeScript useDefineForClassFields was set false, and the reducer wrapper received explicit state/action types. Subsequent builds passed.
2. The first Testcontainers 4.8.1 restore failed because its SSH.NET dependency had high-severity advisories. Testcontainers was updated within major 4 to 4.17.0. Compilation then found an obsolete PostgreSqlBuilder constructor; using the supported image constructor fixed it. The real database tests passed afterwards.
3. The initial custom Karma configuration omitted the Jasmine framework registration, causing “describe is not defined”. Explicit Jasmine framework/plugins were configured. A delete-confirmation component test also failed because it changed an OnPush field outside its event flow; it was corrected to click the actual Delete and Cancel controls and await Angular stability. The UI behavior is additionally tested by Cucumber.
4. ESLint, Stylelint and formatting checks found an unused test import, compact SCSS formatting and an empty root stylesheet. Imports and styles were corrected. ESLint 9's unsupported-version warning led to ESLint 10 with a compatible RxJS plugin and explicit @eslint/js dependency; peer requirements were checked.
5. Integrated-browser visual inspection found partially unstyled controls despite passing functional tests. Angular's critical CSS optimization had emitted a stylesheet with media=print and an inline onload handler blocked by CSP. Critical CSS inlining was disabled, preserving the CSP. Reload confirmed that full styling applied.
6. Final lifetime review changed NpgsqlDataSource registration to a singleton factory, so the service provider owns and disposes the connection pool.
7. A later format verification found CRLF/encoding inconsistencies in generated C# sample files after EditorConfig was introduced. dotnet format normalized them; the weather sample was preserved.
8. npm audit originally reported 15 moderate and one high finding. Added development tooling changed the full graph to 18 moderate and one high. Compatible `npm audit fix` did not eliminate them. No `--force` or unverified transitive major override was used. [Audit review](docs/dependency-audit.md), [raw audit](docs/dependency-audit.json), and [dependency paths](docs/dependency-paths.txt) identify affected packages, ranges and proposed incompatible changes. Production-only audit is clean; that does not resolve development-tooling risks.

## Executed verification

Commands were run locally in the actual repository. The task-local .NET SDK was used because the system SDK was .NET 9. Colima was started and Docker Compose installed to enable integrated execution. Tests used Playwright's owned Chromium, not Jorge's personal Chrome or an Android emulator.

- `dotnet restore TaskLane.sln --locked-mode`: passed.
- `dotnet build TaskLane.sln --no-restore --configuration Release`: passed, zero warnings/errors, analyzers enabled.
- `dotnet format TaskLane.sln --no-restore --verify-no-changes`: passed after line-ending normalization.
- `dotnet test TaskLane.sln --no-restore --configuration Release`: 15 unit tests and four real PostgreSQL/API integration tests passed.
- `npm ci`: completed using the committed lockfile.
- `npm run lint`, `lint:styles`, `format:check`, `typecheck`, `test:coverage`, `build` and combined `validate`: executed. Final results are recorded in [verification evidence](docs/genai/verification.txt).
- `docker compose up --build`: completed from new named database/key volumes; PostgreSQL, API and frontend became healthy. API preparation ran before HTTP serving. Subsequent rebuilt startup was also exercised.
- `npm run test:e2e`: five Cucumber scenarios and 21 steps passed against Compose. They cover registration/login/logout, CRUD/detail/edit, completion/reopening, reload persistence, canceled/confirmed deletion, invalid forms, failed-request recovery, foreign-user isolation and narrow-screen layout, search and status filtering.
- `python3 scripts/verify-lifecycle.py`: passed. A task, leap-day calendar date, session and demo counts (two users/six tasks) survived restart and normal Compose down/up. The verification record is retained. Integration tests separately ran migration/seed preparation twice, verified no duplicates and preserved edits, and reopened database connections to verify storage.
- Integrated browser: demo login and task rendering inspected; corrected stylesheet verified; 375px viewport reported scrollWidth=innerWidth=375. Viewport override was reset.
- Registry manifests: selected postgres, node, nginx, .NET SDK and ASP.NET images contain both amd64 and arm64 variants. Actual execution was on Apple Silicon.

## Remaining limits
The full development dependency audit remains unresolved as documented. Before initial repository publication, verification was local and x86_64 execution had not been tested. Hosted verification results are available in [GitHub Actions](https://github.com/jorgelo920708/tasklane/actions). Local demo HTTP, secrets and key-ring storage require production configuration/hardening before public deployment; there is no distributed logout/revocation, password reset, email verification, pagination or edit-conflict protection. No production deployment was performed. The generated weather endpoint remains intentionally. Initial implementation followed the supplied requirements; the original interview PDF was subsequently retrieved from the exercise email and reviewed, including its three rendered pages. The interpretation of separate accounts/tasks API areas remains an assumption.

## Unintended tooling side effect
An early continuation npm command ran from the repository root instead of frontend. npm resolved the existing parent project and refreshed `/Users/jorge/package-lock.json`; `/Users/jorge/package.json` was unchanged. No original snapshot or parent Git repository was available, so it was not overwritten with a guessed restoration. The user was notified. Subsequent npm calls use frontend explicitly.

## Branding and modal UI follow-up
The user first requested a TaskLane logo and favicon, then asked: “con ese logo rediseña la pagina pls el login y el dashboard y pon un pinchi modal en vez de pasar a otra pagina”. The existing implementation and working changes were preserved.

Codex authored an editable TL monogram in SVG using the existing #3154be accent. rsvg-convert rasterized that SVG and Pillow packaged the ICO (16/32/48 pixels) and 180px touch icon. No ImageGen API or runtime AI dependency was used. The SVG, ICO and touch icon returned HTTP 200 with their expected MIME types after the frontend rebuild. The first Prettier exec used paths relative to the wrong working directory and matched no files; running it from frontend corrected this without changing unrelated package files.

The login/registration view now uses a split desktop layout and a compact mobile layout. The workspace uses an aligned task list with responsive cards. Task creation, editing, details and deletion confirmation now use a shared native dialog. Task mutation effects refresh state without route navigation; task form/detail components use inputs and events while retaining their feature facades. Successful mutations close the dialog; validation/HTTP failures keep it open. Dismissal is blocked while saving/deleting. Keyboard focus is contained and restored when the dialog closes.

Actual issues found during implementation: an overly broad import edit placed Router/NavigationEnd in component imports (fixed to retain them only as TypeScript dependencies); lint found a negated AsyncPipe expression and SCSS selector ordering (corrected); the first integrated Cucumber run could not match required labels containing decorative asterisks (labels were kept plain and native required attributes added); native dialog Tab could move focus to browser chrome (explicit Tab/Shift+Tab containment added on a focusable content group). The mobile task rows were adjusted to give titles the full card width. These are observed corrections, not claimed successes from the initial failing run.

The subsequent integrated run passed all CRUD/filter/mobile scenarios but exposed focus restoration after Escape: the dialog was gone before focus returned to the opening control. The dialog now records the opening element and restores focus in a microtask after Angular removes the dialog view. A dedicated component regression test was added. This correction uses no real-time sleep and preserves native modal behavior.

Final follow-up verification: `npm run validate` passed (ESLint/architecture, Stylelint, Prettier, strict application/spec/E2E TypeScript, 63 Jasmine tests, and production build). Coverage: statements 93.04%, lines 97.48%, functions 91.81%, branches 87.98%. The rebuilt Compose frontend became healthy. `npm run test:e2e` then passed all six Cucumber scenarios and 24 steps, including unchanged task-list URLs for modal workflows, CRUD, filtering, mobile layout, keyboard containment, Escape and opening-control focus restoration. [Final logs](docs/genai/redesign-verification.txt) and [initial failing E2E run](docs/genai/redesign-initial-e2e.txt) preserve actual evidence.

## Task-table usability follow-up
The user supplied a screenshot and requested: “rediseña la tabla hazla mas intuitiva”. The resulting semantic table uses compact rows, a completion checkbox, title buttons for details, readable calendar dates and a three-dot disclosure containing Edit/Delete. Empty descriptions are omitted, search applies automatically, and Clear filters resets both controls. Existing rows remain present during refresh. Mobile rows retain a full-width title and place status/date below it. Existing modal workflows are preserved.

The checkbox resets its immediate native toggle and waits for the server-confirmed store result, so failed requests cannot leave a false completed state. The native disclosure supports keyboard activation, Escape, outside clicks and opening-control focus restoration. The first Cucumber run failed two scenarios because its role-based selector did not resolve the native summary element in Playwright. Actual integrated-browser inspection showed a working disclosure; using its accessible label corrected the test selector without adding redundant ARIA behavior. Shared controls were extracted into a reusable stylesheet, and a decorative shadow was removed to keep the existing component CSS budget without raising it.

Verification: frontend lint/architecture, styles, formatting and strict TypeScript passed; 69 Jasmine tests passed with coverage of 93.49% statements, 89.61% branches, 93.25% functions and 97.16% lines. A final production build passed without budget warnings, the rebuilt Compose frontend became healthy, and seven Cucumber scenarios / 27 steps passed. Integrated-browser inspection confirmed the desktop table, Edit modal, mobile layout at 375px with no horizontal overflow, and an unclipped last-row actions disclosure. The viewport override was reset. [Verification logs](docs/genai/table-verification.txt) preserve the executed results. Backend code was unchanged, so its earlier test results were not rerun or represented as new results.

The user also requested no tool branding in code or branch names. Inspection found none in application source, scripts, configuration or branch names; the only branch is main. The existing authentic GenAI evidence remains documentation, separate from application code. At that checkpoint no remote publication or email submission had been performed.

## Filename and publication follow-up
The user subsequently requested: “cambia el archivo a GENAI.md como pide el correo y súbelo a un solo repo público en GitHub porfa”. This supersedes the original prompt's filename capitalization. The root file is now GENAI.md and current README/presentation references use that name. Preserved prompt files remain unchanged as historical evidence. Git records the capitalization change through an intermediate rename so Linux checkouts receive the correct filename.

The selected public repository is [jorgelo920708/tasklane](https://github.com/jorgelo920708/tasklane), containing the frontend, backend, Compose configuration, tests and documentation together on main. Publication is separate from sending the interview submission email. This documentation change does not alter application behavior or introduce a runtime AI dependency; the previously recorded application tests were not rerun for the filename change. Tracked-path and documentation-link checks verify the renamed file and current references.
