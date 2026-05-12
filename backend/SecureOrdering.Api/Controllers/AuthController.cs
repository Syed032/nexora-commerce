using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Auth;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Security;
using SecureOrdering.Api.Services;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    ApplicationDbContext dbContext,
    IPasswordService passwordService,
    ITokenService tokenService,
    IConfiguration configuration,
    IWebHostEnvironment environment) : ControllerBase
{
    private const string RefreshTokenCookieName = "secure_ordering_refresh_token";

    private BadRequestObjectResult BadRequestMessage(string message) => BadRequest(new { message });
    private UnauthorizedObjectResult UnauthorizedMessage(string message) => Unauthorized(new { message });
    private NotFoundObjectResult NotFoundMessage(string message) => NotFound(new { message });

    // Stores the refresh token in a secure cookie so the frontend can ask for a new JWT later.
    private void SetRefreshTokenCookie(string refreshToken, DateTime expiresAtUtc)
    {
        Response.Cookies.Append(RefreshTokenCookieName, refreshToken, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = !environment.IsDevelopment(),
            Expires = new DateTimeOffset(expiresAtUtc),
            IsEssential = true
        });
    }

    private void ClearRefreshTokenCookie()
    {
        Response.Cookies.Delete(RefreshTokenCookieName, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = !environment.IsDevelopment(),
            IsEssential = true
        });
    }

    private static string NormalizeEmail(string email)
    {
        return email.Trim().ToLowerInvariant();
    }

    // For demo purposes, if duplicate rows ever exist we simply use the most recent one.
    private Task<AppUser?> FindUserByEmailAsync(string normalizedEmail)
    {
        return dbContext.Users
            .Where(user => user.Email == normalizedEmail)
            .OrderByDescending(user => user.CreatedAtUtc)
            .FirstOrDefaultAsync();
    }

    private DateTime GetRefreshTokenExpiryUtc()
    {
        var refreshTokenExpiryDays = int.Parse(configuration["Jwt:RefreshTokenExpiryDays"] ?? "14");
        return DateTime.UtcNow.AddDays(refreshTokenExpiryDays);
    }

    // Creates a simple session: one active refresh token row per user and one JWT response.
    private async Task<AuthResponse> CreateSessionAsync(AppUser user)
    {
        var refreshTokenValue = tokenService.GenerateRefreshToken();
        var refreshTokenExpiresAtUtc = GetRefreshTokenExpiryUtc();

        var existingTokens = await dbContext.RefreshTokens
            .Where(token => token.UserId == user.Id)
            .ToListAsync();

        if (existingTokens.Count > 0)
        {
            dbContext.RefreshTokens.RemoveRange(existingTokens);
        }

        dbContext.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            Token = refreshTokenValue,
            ExpiresAtUtc = refreshTokenExpiresAtUtc
        });

        await dbContext.SaveChangesAsync();
        SetRefreshTokenCookie(refreshTokenValue, refreshTokenExpiresAtUtc);
        return tokenService.CreateAuthResponse(user);
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var exists = await dbContext.Users.AnyAsync(user => user.Email == normalizedEmail);

        if (exists)
        {
            return BadRequestMessage("An account with this email already exists.");
        }

        try
        {
            PasswordPolicy.EnsureValid(request.Password);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequestMessage(ex.Message);
        }

        var user = new AppUser
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = passwordService.HashPassword(request.Password)
        };

        await using var transaction = await dbContext.Database.BeginTransactionAsync();

        try
        {
            dbContext.Users.Add(user);
            await dbContext.SaveChangesAsync();

            var response = await CreateSessionAsync(user);
            await transaction.CommitAsync();

            return Ok(response);
        }
        catch (DbUpdateException ex)
        {
            await transaction.RollbackAsync();

            var detailedMessage = ex.InnerException?.Message ?? ex.Message;
            if (environment.IsDevelopment() && !string.IsNullOrWhiteSpace(detailedMessage))
            {
                return BadRequestMessage(detailedMessage);
            }

            return BadRequestMessage("Unable to create account. Please try a different email address.");
        }
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var user = await FindUserByEmailAsync(normalizedEmail);
        if (user is null)
        {
            return UnauthorizedMessage("Invalid email or password.");
        }

        if (!passwordService.VerifyPassword(request.Password, user.PasswordHash))
        {
            return UnauthorizedMessage("Invalid email or password.");
        }

        user.LastLoginAtUtc = DateTime.UtcNow;
        user.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();

        return Ok(await CreateSessionAsync(user));
    }

    [HttpPost("forgot-password")]
    public async Task<ActionResult<ForgotPasswordResponse>> ForgotPassword(ForgotPasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var user = await FindUserByEmailAsync(normalizedEmail);

        if (user is null)
        {
            return NotFoundMessage("No account was found for that email address.");
        }

        return Ok(new ForgotPasswordResponse
        {
            Message = "We found your account. You can change your password on the next screen.",
            Email = user.Email
        });
    }

    [HttpPost("reset-password")]
    public async Task<ActionResult> ResetPassword(ResetPasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        try
        {
            PasswordPolicy.EnsureValid(request.NewPassword);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequestMessage(ex.Message);
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var user = await FindUserByEmailAsync(normalizedEmail);
        if (user is null)
        {
            return NotFoundMessage("No account was found for that email address.");
        }

        user.PasswordHash = passwordService.HashPassword(request.NewPassword);
        user.UpdatedAtUtc = DateTime.UtcNow;

        var refreshTokens = await dbContext.RefreshTokens
            .Where(token => token.UserId == user.Id)
            .ToListAsync();

        dbContext.RefreshTokens.RemoveRange(refreshTokens);

        await dbContext.SaveChangesAsync();
        ClearRefreshTokenCookie();

        return Ok(new { message = "Password reset successfully. You can now login with your new password." });
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponse>> Refresh()
    {
        var token = Request.Cookies[RefreshTokenCookieName];
        if (string.IsNullOrWhiteSpace(token))
        {
            return UnauthorizedMessage("Refresh token cookie is missing.");
        }

        // For this demo project we keep refresh simple: one stored token, one expiry check.
        var refreshToken = await dbContext.RefreshTokens
            .Include(item => item.User)
            .Where(item => item.Token == token)
            .OrderByDescending(item => item.CreatedAtUtc)
            .FirstOrDefaultAsync();

        if (refreshToken is null)
        {
            return UnauthorizedMessage("Invalid refresh token.");
        }

        if (refreshToken.ExpiresAtUtc <= DateTime.UtcNow)
        {
            dbContext.RefreshTokens.Remove(refreshToken);
            await dbContext.SaveChangesAsync();
            ClearRefreshTokenCookie();
            return UnauthorizedMessage("Refresh token has expired.");
        }

        return Ok(tokenService.CreateAuthResponse(refreshToken.User));
    }

    [HttpPost("logout")]
    public async Task<ActionResult> Logout()
    {
        var token = Request.Cookies[RefreshTokenCookieName];
        if (!string.IsNullOrWhiteSpace(token))
        {
            var refreshToken = await dbContext.RefreshTokens
                .Where(item => item.Token == token)
                .OrderByDescending(item => item.CreatedAtUtc)
                .FirstOrDefaultAsync();

            if (refreshToken is not null)
            {
                dbContext.RefreshTokens.Remove(refreshToken);
                await dbContext.SaveChangesAsync();
            }
        }

        ClearRefreshTokenCookie();
        return NoContent();
    }
}
