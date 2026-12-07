# GenAI development record

## Objective
Use generative AI to develop and critically review a task-management API as part of the Ballast Lane exercise.

## Tool and prompt
The tool is Codex. The exact model identifier is not available in this record. The user supplied the complete TaskLane request in the attached `Pasted text.txt`; it asks: “Build and fully implement TaskLane, a full-stack application for the ‘Ballast Lane — .NET Technical Interview Exercise — V5’.” It specifies an ASP.NET Core task-management API with title, description, status, due_date and an associated user, PostgreSQL, authentication, owner authorization, validation, and tests. The full prompt is preserved in the conversation attachment, outside this repository.

## Development evidence
This record was created before implementation. Results, review, and verification will be recorded as work proceeds; missing evidence will not be invented.

## Initial output and review
The first task-rule tests were written before the implementation. The initial `dotnet test backend/TaskLane.Domain.Tests --nologo` failed to compile because `TaskRules` did not exist. `TaskRules` was then added with title trimming, a 200-character title limit, a 2,000-character description limit, the three allowed statuses, and a derived overdue check that accepts an explicit calendar date. The same command passed seven tests. The initial `TaskService` tests likewise failed to compile before its implementation, then passed with the domain tests: nine tests total. The service currently supports only creation and lookup through an abstract repository; authorization must still be enforced at the API and persistence boundaries. Date policy has not yet been integrated into an API or UI.

The Angular CLI 21 scaffold generated a welcome page and a sample ASP.NET weather endpoint; neither is the requested application. The generator and npm installed dependencies; `npm audit` reported 15 moderate and one high finding including development dependencies. `npm audit --omit=dev` reported zero findings. These findings require review and may change over time.

## Limitations
No authentication, database implementation, migrations, seed data, task API, application UI, integration tests, or Docker Compose deployment exists yet. No claims of verification of these features can be made. No initial output beyond the files and test failures described above was preserved as a separate snapshot.

## Additional checks
`dotnet build TaskLane.sln --nologo` succeeded with zero warnings and errors. `npm run build` succeeded for the generated Angular scaffold; that does not verify the requested UI. Docker Compose was not run: the CLI plugin is unavailable. Colima was started for investigation and stopped again. No end-to-end, persistence, authentication, accessibility, lint, format, or coverage checks have been completed.

## Continuation checkpoint
The user requested continuing the existing implementation without regeneration or reset. The reported nine-test checkpoint was inspected. No .git directory or project ARCHITECTURE.md existed. Implementation checklist: persistence/migrations/seed; authentication and owner-scoped CRUD; Angular feature/store/facade UI; Compose; integration and E2E tests; quality checks and documentation.

Automatic approval review rejected the previous command containing `rm -f` to delete the generated weather example, stating “rm -f style commands are not permitted. Use a safer approach”. The user explicitly instructed preserving it and not retrying deletion through another tool. The sample files remain in place; independent implementation continues. The current continuation model is identified by the environment as gpt-6.1-sol.
