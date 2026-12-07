namespace TaskLane.Api.Controllers;

public sealed record AuthenticationResponse(AccountResponse Account, string AccessToken, string TokenType, int ExpiresIn);
