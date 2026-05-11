using SecureOrdering.Api.Dtos.Auth;
using SecureOrdering.Api.Entities;

namespace SecureOrdering.Api.Services;

public interface ITokenService
{
    AuthResponse CreateAuthResponse(AppUser user);
    string GenerateRefreshToken();
}
