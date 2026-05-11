using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Enums;

namespace SecureOrdering.Api.Services;

public class DataSeeder(
    ApplicationDbContext dbContext,
    IPasswordService passwordService) : ISeeder
{
    public async Task SeedAsync()
    {
        await EnsureDemoUserAsync(
            fullName: "Admin User",
            email: "admin@secureordering.com",
            password: "Admin@123",
            role: UserRole.Admin);

        await EnsureDemoUserAsync(
            fullName: "Demo Customer",
            email: "customer@secureordering.com",
            password: "Customer@123",
            role: UserRole.Customer);

        await dbContext.SaveChangesAsync();
    }

    private async Task EnsureDemoUserAsync(string fullName, string email, string password, UserRole role)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var existingUser = await dbContext.Users.SingleOrDefaultAsync(user => user.Email == normalizedEmail);

        if (existingUser is null)
        {
            dbContext.Users.Add(new AppUser
            {
                FullName = fullName,
                Email = normalizedEmail,
                PasswordHash = passwordService.HashPassword(password),
                Role = role
            });

            return;
        }

        existingUser.FullName = fullName;
        existingUser.Email = normalizedEmail;
        existingUser.PasswordHash = passwordService.HashPassword(password);
        existingUser.Role = role;
        existingUser.UpdatedAtUtc = DateTime.UtcNow;
    }
}
