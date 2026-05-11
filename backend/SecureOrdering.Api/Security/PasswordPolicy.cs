namespace SecureOrdering.Api.Security;

public static class PasswordPolicy
{
    public static void EnsureValid(string password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 8 || password.Length > 64)
        {
            throw new InvalidOperationException("Password must be between 8 and 64 characters.");
        }

        if (!password.Any(char.IsUpper))
        {
            throw new InvalidOperationException("Password must include at least one uppercase letter.");
        }

        if (!password.Any(char.IsLower))
        {
            throw new InvalidOperationException("Password must include at least one lowercase letter.");
        }

        if (!password.Any(char.IsDigit))
        {
            throw new InvalidOperationException("Password must include at least one number.");
        }

        if (!password.Any(ch => !char.IsLetterOrDigit(ch)))
        {
            throw new InvalidOperationException("Password must include at least one special character.");
        }
    }
}
