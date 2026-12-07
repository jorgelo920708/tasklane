# TaskLane presentation outline

1. **User story (1 minute):** A registered user organizes personal tasks, sets due dates, and tracks completion. Show the small, focused task list.
2. **Demonstration (3 minutes):** Log in as Alex, create a task in its modal, inspect details without leaving the list, edit the due date, complete and reopen it, cancel deletion, then confirm deletion. Refresh to demonstrate persistence. Log in as Sam to show independent ownership.
3. **Architecture (2 minutes):** Angular standalone pages → facades → NgRx effects → HTTP services → ASP.NET accounts/tasks controllers → application services → Npgsql repositories → local PostgreSQL. Explain why a monolith and direct SQL are sufficient.
4. **Rules and security (2 minutes):** Owner identity comes from the protected cookie; SQL scopes every task operation. PasswordHasher stores hashes. Calendar dates are preserved and overdue uses the UTC date. Show a rejected cross-user request and validation ProblemDetails.
5. **Startup and tests (2 minutes):** Compose readiness → database creation → transactional versioned migrations → idempotent demo seeds → HTTP serving. Show tests and the local-volume lifecycle.
6. **GenAI (2 minutes):** Open root genAI.md and preserved prompts. Discuss initial rule tests, generated code review, the vulnerable test dependency, the CSP stylesheet issue, and the distinction between tested evidence and assumptions.

The exercise wording about a “second API” is ambiguous. TaskLane implements separate accounts/tasks API areas in one process; this is an implementation assumption, not a confirmed Ballast Lane requirement.
