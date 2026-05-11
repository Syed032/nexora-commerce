using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Auth;

public class ResetPasswordRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(8), MaxLength(64)]
    public string NewPassword { get; set; } = string.Empty;
}
