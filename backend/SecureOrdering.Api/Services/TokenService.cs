using Microsoft.IdentityModel.Tokens;
using SecureOrdering.Api.Dtos.Auth;
using SecureOrdering.Api.Dtos.Users;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Security;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Security.Claims;
using System.Text;

namespace SecureOrdering.Api.Services;

public class TokenService(IConfiguration configuration) : ITokenService
{
    public AuthResponse CreateAuthResponse(AppUser user)
    {
        var expiryMinutes = int.Parse(configuration["Jwt:ExpiryMinutes"] ?? "180");
        var expiresAtUtc = DateTime.UtcNow.AddMinutes(expiryMinutes);
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Key"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Role, user.Role.ToString())
        };
        claims.AddRange(AppPermissions.ForRole(user.Role)
            .Select(permission => new Claim(PermissionClaimTypes.Permission, permission)));

        var token = new JwtSecurityToken(
            issuer: configuration["Jwt:Issuer"],
            audience: configuration["Jwt:Audience"],
            claims: claims,
            expires: expiresAtUtc,
            signingCredentials: credentials);

        return new AuthResponse
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            ExpiresAtUtc = expiresAtUtc,
            User = new UserSummary
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString(),
                CreatedAtUtc = user.CreatedAtUtc,
                Permissions = AppPermissions.ForRole(user.Role)
            }
        };
    }

    public string GenerateRefreshToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(bytes);
    }
}
