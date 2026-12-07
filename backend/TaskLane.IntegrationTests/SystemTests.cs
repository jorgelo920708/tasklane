using TaskLane.Domain;
using System.Net;
using System.Net.Http.Json;
using System.Net.Http.Headers;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.IdentityModel.Tokens;
using TaskLane.Api.Authentication;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Npgsql;
using TaskLane.Application;
using TaskLane.Infrastructure;
using Testcontainers.PostgreSql;

namespace TaskLane.IntegrationTests;

public sealed class SystemFixture : IAsyncLifetime
{
    public PostgreSqlContainer Database { get; } = new PostgreSqlBuilder("postgres:17.7-alpine").Build();
    public string SigningKey { get; } = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
    public WebApplicationFactory<Program> Factory { get; private set; } = null!;
    public async Task InitializeAsync()
    {
        await Database.StartAsync();
        Factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.UseSetting("ConnectionStrings:Database", Database.GetConnectionString()).UseSetting("Demo:Enabled", "true").UseSetting("Authentication:JwtSigningKey", SigningKey));
        using var client = Factory.CreateClient();
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/health")).StatusCode);
    }
    public async Task DisposeAsync() { await Factory.DisposeAsync(); await Database.DisposeAsync(); }
    public HttpClient Client()
    {
        var client = Factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false, AllowAutoRedirect = false });
        client.DefaultRequestHeaders.Add("X-TaskLane-Request", "1");
        return client;
    }
}
public sealed class SystemTests(SystemFixture fixture) : IClassFixture<SystemFixture>
{
    private static async Task Register(HttpClient client)
    {
        var result = await client.PostAsJsonAsync("/api/accounts/register", new { name = "Integration User", email = $"user-{Guid.NewGuid()}@example.test", password = "ValidPassword123!" });
        await Authorize(client, result, HttpStatusCode.Created);
    }

    private static async Task Authorize(HttpClient client, HttpResponseMessage response, HttpStatusCode expectedStatus)
    {
        Assert.Equal(expectedStatus, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Bearer", payload.GetProperty("tokenType").GetString());
        Assert.Equal(JwtTokenService.LifetimeSeconds, payload.GetProperty("expiresIn").GetInt32());
        var accessToken = payload.GetProperty("accessToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(accessToken));
        Assert.False(response.Headers.Contains("Set-Cookie"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
    }

    [Fact]
    public async Task RegistrationLoginLogoutAndNormalizedEmail()
    {
        using var client = fixture.Client();
        var email = $"User-{Guid.NewGuid()}@Example.Test";
        await Authorize(client, await client.PostAsJsonAsync("/api/accounts/register", new { name = "Ada", email, password = "ValidPassword123!" }), HttpStatusCode.Created);
        var me = await client.GetFromJsonAsync<JsonElement>("/api/accounts/me");
        Assert.Equal(email.ToLowerInvariant(), me.GetProperty("email").GetString());
        Assert.False(me.TryGetProperty("passwordHash", out _));
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/accounts/logout", new { })).StatusCode);
        client.DefaultRequestHeaders.Authorization = null;
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/accounts/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/accounts/login", new { email, password = "wrong" })).StatusCode);
        await Authorize(client, await client.PostAsJsonAsync("/api/accounts/login", new { email, password = "ValidPassword123!" }), HttpStatusCode.OK);
        Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsJsonAsync("/api/accounts/register", new { name = "Another", email = email.ToLowerInvariant(), password = "ValidPassword123!" })).StatusCode);
    }
    [Fact]
    public async Task JwtBearerRejectsTamperedExpiredAndIncorrectClaims()
    {
        using var client = fixture.Client();
        await Authorize(client, await client.PostAsJsonAsync("/api/accounts/login", new { email = "alex@tasklane.local", password = "TaskLane!2026" }), HttpStatusCode.OK);
        var validToken = client.DefaultRequestHeaders.Authorization!.Parameter!;
        var parsedToken = new JwtSecurityTokenHandler().ReadJwtToken(validToken);
        var subject = parsedToken.Subject;
        Assert.True(Guid.TryParse(subject, out _));
        Assert.Equal(JwtTokenService.Issuer, parsedToken.Issuer);
        Assert.Contains(JwtTokenService.Audience, parsedToken.Audiences);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/tasks")).StatusCode);

        var now = DateTime.UtcNow;
        var signingKey = new SymmetricSecurityKey(Convert.FromBase64String(fixture.SigningKey));
        string CreateToken(string issuer, string audience, string owner, DateTime expires, SymmetricSecurityKey key)
        {
            var token = new JwtSecurityToken(issuer, audience,
                [new Claim(JwtRegisteredClaimNames.Sub, owner)],
                now.AddMinutes(-5), expires, new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        var invalidTokens = new[]
        {
            "not-a-jwt",
            CreateToken(JwtTokenService.Issuer, JwtTokenService.Audience, subject, now.AddMinutes(5), new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32))),
            CreateToken(JwtTokenService.Issuer, JwtTokenService.Audience, subject, now.AddMinutes(-1), signingKey),
            CreateToken("another-issuer", JwtTokenService.Audience, subject, now.AddMinutes(5), signingKey),
            CreateToken(JwtTokenService.Issuer, "another-audience", subject, now.AddMinutes(5), signingKey),
            CreateToken(JwtTokenService.Issuer, JwtTokenService.Audience, "invalid-owner", now.AddMinutes(5), signingKey)
        };
        foreach (var invalidToken in invalidTokens)
        {
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", invalidToken);
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/tasks")).StatusCode);
        }
        client.DefaultRequestHeaders.Authorization = null;
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/tasks")).StatusCode);
    }
    [Fact]
    public async Task SwaggerDocumentsBearerAuthentication()
    {
        using var client = fixture.Client();
        var page = await client.GetAsync("/swagger/index.html");
        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
        Assert.Contains("TaskLane REST API", await page.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/swagger/swagger-ui-bundle.js")).StatusCode);
        var initializer = await client.GetAsync("/swagger/tasklane.js");
        Assert.Equal(HttpStatusCode.OK, initializer.StatusCode);
        Assert.Contains("X-TaskLane-Request", await initializer.Content.ReadAsStringAsync());
        var document = await client.GetFromJsonAsync<JsonElement>("/openapi/v1.json");
        var bearer = document.GetProperty("components").GetProperty("securitySchemes").GetProperty("Bearer");
        Assert.Equal("bearer", bearer.GetProperty("scheme").GetString());
        var paths = document.GetProperty("paths");
        var tasks = paths.GetProperty("/api/tasks").GetProperty("get");
        Assert.True(tasks.GetProperty("security")[0].TryGetProperty("Bearer", out _));
        var login = paths.GetProperty("/api/accounts/login").GetProperty("post");
        Assert.False(login.TryGetProperty("security", out var security) && security.GetArrayLength() > 0);
    }

    [Fact]
    public async Task CompleteCrudPreservesDatesAndIsolatesOwners()
    {
        using var owner = fixture.Client(); using var stranger = fixture.Client();
        await Register(owner); await Register(stranger);
        var created = await owner.PostAsJsonAsync("/api/tasks", new { title = "  Unique task  ", description = "Details", due_date = "2024-02-29", userId = Guid.NewGuid() });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var item = await created.Content.ReadFromJsonAsync<JsonElement>();
        var id = item.GetProperty("id").GetString();
        Assert.Equal("Unique task", item.GetProperty("title").GetString());
        Assert.Equal("pending", item.GetProperty("status").GetString());
        Assert.Equal("2024-02-29", item.GetProperty("due_date").GetString());
        Assert.True(item.GetProperty("isOverdue").GetBoolean());
        foreach (var status in new[] { "inProgress", "completed", "pending" })
        {
            var response = await owner.PutAsJsonAsync($"/api/tasks/{id}", new { title = "Updated", description = (string?)null, status, due_date = "2024-02-29" });
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal(status, (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("status").GetString());
        }
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/api/tasks/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PutAsJsonAsync($"/api/tasks/{id}", new { title = "Stolen", status = "completed", due_date = "2026-12-31" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.DeleteAsync($"/api/tasks/{id}")).StatusCode);
        Assert.Empty(await stranger.GetFromJsonAsync<JsonElement[]>("/api/tasks") ?? []);
        Assert.Single(await owner.GetFromJsonAsync<JsonElement[]>("/api/tasks?search=upDATed&status=pending") ?? []);
        Assert.Empty(await owner.GetFromJsonAsync<JsonElement[]>("/api/tasks?status=completed") ?? []);
        Assert.Equal(HttpStatusCode.NoContent, (await owner.DeleteAsync($"/api/tasks/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"/api/tasks/{id}")).StatusCode);
    }
    [Fact]
    public async Task ValidationAndPublicEndpoints()
    {
        using var client = fixture.Client();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/tasks")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/openapi/v1.json")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/accounts/register", new { name = " ", email = "bad", password = "short" })).StatusCode);
        await Register(client);
        foreach (var body in new object[] { new { title = " ", due_date = "2026-01-01" }, new { title = "Missing date" }, new { title = "Invalid date", due_date = "2025-02-29" }, new { title = "Too long", description = new string('x', 2001), due_date = "2026-01-01" } })
        {
            var response = await client.PostAsJsonAsync("/api/tasks", body);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Contains("application/problem+json", response.Content.Headers.ContentType?.ToString());
        }
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/tasks?status=overdue")).StatusCode);
        client.DefaultRequestHeaders.Remove("X-TaskLane-Request");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/tasks", new { title = "Blocked", due_date = "2026-01-01" })).StatusCode);
    }
    [Fact]
    public async Task MigrationsSeedsAndDatabaseConstraints()
    {
        await using var dataSource = NpgsqlDataSource.Create(fixture.Database.GetConnectionString());
        await DatabasePreparation.PrepareAsync(dataSource, true, CancellationToken.None);
        await DatabasePreparation.PrepareAsync(dataSource, true, CancellationToken.None);
        await using var count = dataSource.CreateCommand("SELECT count(*) FROM users WHERE email IN ('alex@tasklane.local','sam@tasklane.local')");
        Assert.Equal(2L, await count.ExecuteScalarAsync());
        await using var seedCount = dataSource.CreateCommand("SELECT count(*) FROM tasks JOIN users ON tasks.owner_id=users.id WHERE email IN ('alex@tasklane.local','sam@tasklane.local')");
        Assert.Equal(6L, await seedCount.ExecuteScalarAsync());
        var accounts = new AccountRepository(dataSource);
        var alex = await accounts.FindByEmailAsync("alex@tasklane.local", CancellationToken.None);
        Assert.NotNull(alex); Assert.NotEqual("TaskLane!2026", alex.PasswordHash);
        Assert.True(new PasswordService().Verify(alex.PasswordHash, "TaskLane!2026"));
        var repository = new TaskRepository(dataSource);
        var task = new TaskItem(Guid.NewGuid(), alex.Id, "Persistence", null, "pending", new DateOnly(2026, 3, 8));
        await repository.SaveAsync(task, CancellationToken.None);
        await using var reopened = NpgsqlDataSource.Create(fixture.Database.GetConnectionString());
        Assert.Equal(task, await new TaskRepository(reopened).GetAsync(alex.Id, task.Id, CancellationToken.None));
        await Assert.ThrowsAsync<PostgresException>(() => repository.SaveAsync(task with { Id = Guid.NewGuid(), OwnerId = Guid.NewGuid() }, CancellationToken.None));
        await Assert.ThrowsAsync<PostgresException>(() => repository.SaveAsync(task with { Id = Guid.NewGuid(), Status = "overdue" }, CancellationToken.None));
        await Assert.ThrowsAsync<PostgresException>(() => repository.SaveAsync(task with { Id = Guid.NewGuid(), Title = " " }, CancellationToken.None));
        Assert.False(await accounts.CreateAsync(alex with { Id = Guid.NewGuid() }, CancellationToken.None));
        await repository.UpdateAsync(task with { Title = "Evaluator edit" }, CancellationToken.None);
        await DatabasePreparation.PrepareAsync(dataSource, true, CancellationToken.None);
        Assert.Equal("Evaluator edit", (await repository.GetAsync(alex.Id, task.Id, CancellationToken.None))?.Title);
    }
}
