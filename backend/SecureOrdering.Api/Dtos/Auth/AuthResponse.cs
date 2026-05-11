using SecureOrdering.Api.Dtos.Users;

namespace SecureOrdering.Api.Dtos.Auth;

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAtUtc { get; set; }
    public UserSummary User { get; set; } = new();
}
