using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Account;

public class UpdateProfileRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
}
