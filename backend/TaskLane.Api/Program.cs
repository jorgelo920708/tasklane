using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using TaskLane.Application;
using TaskLane.Api.Authentication;
using TaskLane.Infrastructure;
using Microsoft.OpenApi;
using Microsoft.AspNetCore.Authorization;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers().ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = context => new BadRequestObjectResult(new ValidationProblemDetails(context.ModelState)));
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info.Title = "TaskLane REST API";
        document.Info.Description = "Register or log in, copy the accessToken, and select Authorize to explore protected task endpoints. Write requests require X-TaskLane-Request: 1.";
        document.Servers = [new OpenApiServer { Url = "/" }];
        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            Description = "Paste the accessToken returned by login or registration."
        };
        return Task.CompletedTask;
    });
    options.AddOperationTransformer((operation, context, cancellationToken) =>
    {
        var metadata = context.Description.ActionDescriptor.EndpointMetadata;
        if (metadata.OfType<IAuthorizeData>().Any() && !metadata.OfType<IAllowAnonymous>().Any())
        {
            operation.Security ??= [];
            operation.Security.Add(new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", context.Document)] = []
            });
        }
        return Task.CompletedTask;
    });
});
builder.Services.AddProblemDetails();
var signingKey = JwtTokenService.LoadSigningKey(builder.Configuration);
builder.Services.AddSingleton(new JwtTokenService(signingKey));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.SaveToken = false;
    options.IncludeErrorDetails = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidIssuer = JwtTokenService.Issuer,
        ValidateAudience = true,
        ValidAudience = JwtTokenService.Audience,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = signingKey,
        RequireSignedTokens = true,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        RequireExpirationTime = true,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero,
        NameClaimType = JwtRegisteredClaimNames.Name
    };
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = context =>
        {
            if (!Guid.TryParse(context.Principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var ownerId) || ownerId == Guid.Empty)
                context.Fail("Invalid subject.");
            return Task.CompletedTask;
        }
    };
});
builder.Services.AddAuthorization();
var connectionString = builder.Configuration.GetConnectionString("Database") ?? throw new InvalidOperationException("ConnectionStrings:Database must be configured.");
builder.Services.AddSingleton(_ => NpgsqlDataSource.Create(connectionString));
builder.Services.AddScoped<ITaskRepository, TaskRepository>();
builder.Services.AddScoped<IAccountRepository, AccountRepository>();
builder.Services.AddSingleton<IPasswordService, PasswordService>();
builder.Services.AddScoped<TaskService>();
builder.Services.AddScoped<AccountService>();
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

if (builder.Configuration.GetValue<bool>("Demo:Enabled") || app.Environment.IsDevelopment())
{
    app.UseStaticFiles();
    app.UseSwaggerUI(options =>
    {
        options.DocumentTitle = "TaskLane REST API";
        options.SwaggerEndpoint("/openapi/v1.json", "TaskLane v1");
        options.IndexStream = () => typeof(Program).Assembly.GetManifestResourceStream("TaskLane.Api.OpenApi.index.html")!;
    });
}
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
