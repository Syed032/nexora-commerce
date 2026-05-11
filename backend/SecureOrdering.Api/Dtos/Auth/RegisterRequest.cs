using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Auth;

public class RegisterRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(8), MaxLength(64)]
    public string Password { get; set; } = string.Empty;
}
