# Railway demonstration

Source: [jorgelo920708/tasklane](https://github.com/jorgelo920708/tasklane), branch main. Frontend, API and all documentation remain in this single repository.

Public application: **https://frontend-production-4a07625f.up.railway.app**.

The TaskLane project has three services in its production environment:

| Service | Build/source | Network and storage |
| --- | --- | --- |
| frontend | Repository directory /frontend, Dockerfile | Public HTTPS domain → container port 80; forwards /api and /openapi to the private API |
| api | Repository root, backend/Dockerfile | Private port 8080; session-keys volume at /keys |
| Postgres | Railway PostgreSQL template (PostgreSQL 18) | Private database with generated credentials and a persistent volume |

Local Compose remains on PostgreSQL 17.7. Both environments run the same application migrations and seed logic. Railway has an independent database, so publishing the repository does not upload records from the local database. Demo seeding creates the documented shared accounts; a newly registered account starts with its own empty task list.

API variables:

```text
ASPNETCORE_URLS=http://[::]:8080
PORT=8080
Demo__Enabled=true
Authentication__RequireSecureCookie=true
DataProtection__KeyDirectory=/keys
RAILWAY_RUN_UID=0
ConnectionStrings__Database=Host=${{Postgres.PGHOST}};Port=${{Postgres.PGPORT}};Database=${{Postgres.PGDATABASE}};Username=${{Postgres.PGUSER}};Password=${{Postgres.PGPASSWORD}};SSL Mode=Require
```

The connection string uses Railway variable references; no generated credential is committed. RAILWAY_RUN_UID=0 allows the entrypoint to prepare the root-owned mounted directory. It immediately executes the API as the unprivileged app user through gosu. Session keys persist across redeploys; they are not committed or copied into an image. The key-ring files are permission restricted but are not encrypted at the application layer.

Frontend variables:

```text
API_UPSTREAM=${{api.RAILWAY_PRIVATE_DOMAIN}}:8080
PORT=80
```

Nginx's standard startup templating replaces API_UPSTREAM. Its default remains api:8080 for local Compose. The image's local-resolver startup helper supplies the container DNS servers. A shared upstream zone re-resolves the API hostname every ten seconds, allowing new API container addresses after redeployment without rebuilding the frontend. All browser requests use the frontend's origin, so no public API domain or CORS exception is required. The frontend sends HSTS on HTTPS responses; the API explicitly issues Secure, HttpOnly, SameSite=Strict session cookies for the Railway instance.

Both application services use /api/health as their deployment health check with a 180-second timeout. The endpoint becomes ready only after database preparation. The frontend check also verifies its connection through to the API/database. Deploy the database first, then the API, then the frontend. The services follow main; changes under /backend plus the shared .NET build files trigger API builds, while /frontend changes trigger frontend builds. Documentation-only changes do not rebuild the Railway services. GitHub Actions independently runs backend, frontend and integrated checks.

This is the interview demonstration, with shared demo accounts and the limitations recorded in README.md. Publishing or deploying it is separate from emailing the exercise submission.

Verification: the three services became healthy; seven Cucumber scenarios / 27 steps passed against the final public HTTPS application. A separate authenticated session and stored task survived API redeployment while the frontend stayed running. The integrated browser retained its demo session and rendered task details in the modal. HTTPS/cookie/header checks and the hosted GitHub workflow also passed. [Recorded results](genai/railway-verification.txt).
