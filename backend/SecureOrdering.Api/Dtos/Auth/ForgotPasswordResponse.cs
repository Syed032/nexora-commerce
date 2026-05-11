namespace SecureOrdering.Api.Dtos.Auth;

public class ForgotPasswordResponse
{
    public string Message { get; set; } = string.Empty;
    public string? Email { get; set; }
}
