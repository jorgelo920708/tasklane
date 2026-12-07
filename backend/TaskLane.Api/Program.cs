using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using TaskLane.Application;
using TaskLane.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers().ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = context => new BadRequestObjectResult(new ValidationProblemDetails(context.ModelState)));
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    options.Cookie.Name = "tasklane_session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Configuration.GetValue<bool>("Authentication:RequireSecureCookie") ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = false;
    options.Events.OnRedirectToLogin = context => { context.Response.StatusCode = 401; return Task.CompletedTask; };
    options.Events.OnRedirectToAccessDenied = context => { context.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.AddAuthorization();
var connectionString = builder.Configuration.GetConnectionString("Database") ?? throw new InvalidOperationException("ConnectionStrings:Database must be configured.");
builder.Services.AddSingleton(_ => NpgsqlDataSource.Create(connectionString));
builder.Services.AddScoped<ITaskRepository, TaskRepository>();
builder.Services.AddScoped<IAccountRepository, AccountRepository>();
builder.Services.AddSingleton<IPasswordService, PasswordService>();
builder.Services.AddScoped<TaskService>();
builder.Services.AddScoped<AccountService>();
var keyDirectory = builder.Configuration["DataProtection:KeyDirectory"];
if (keyDirectory is not null) builder.Services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(keyDirectory)).SetApplicationName("TaskLane");
var app = builder.Build();
app.UseExceptionHandler(error => error.Run(async context =>
{
    var exception = context.Features.Get<IExceptionHandlerFeature>()?.Error;
    var status = exception switch { ArgumentException => 400, DuplicateEmailException => 409, _ => 500 };
    await Results.Problem(statusCode: status, title: status switch { 400 => "Validation failed", 409 => "Email already registered", _ => "An unexpected error occurred" }, detail: status == 400 ? exception?.Message : null).ExecuteAsync(context);
}));
// A non-simple header prevents browser CSRF; no cross-origin policy is enabled.
app.Use(async (context, next) =>
{
    if (HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPut(context.Request.Method) || HttpMethods.IsDelete(context.Request.Method) || HttpMethods.IsPatch(context.Request.Method))
    {
        if (context.Request.Headers["X-TaskLane-Request"] != "1")
        {
            await Results.Problem(statusCode: 403, title: "Missing request protection header").ExecuteAsync(context);
            return;
        }
    }
    await next(context);
});
app.UseStatusCodePages(async context => await Results.Problem(statusCode: context.HttpContext.Response.StatusCode).ExecuteAsync(context.HttpContext));
app.UseAuthentication();
app.UseAuthorization();

app.MapOpenApi();
app.MapControllers();
app.MapGet("/api/health", async (NpgsqlDataSource dataSource, CancellationToken cancellationToken) =>
{
    await using var command = dataSource.CreateCommand("SELECT 1 FROM schema_migrations LIMIT 1");
    return await command.ExecuteScalarAsync(cancellationToken) is not null ? Results.Ok(new { status = "ready" }) : Results.StatusCode(503);
});
await DatabasePreparation.EnsureDatabaseAsync(connectionString, app.Lifetime.ApplicationStopping);
await DatabasePreparation.PrepareAsync(app.Services.GetRequiredService<NpgsqlDataSource>(), builder.Configuration.GetValue<bool>("Demo:Enabled"), app.Lifetime.ApplicationStopping);
app.Logger.LogInformation("TaskLane database ready; starting HTTP server");
await app.RunAsync();
public partial class Program;
