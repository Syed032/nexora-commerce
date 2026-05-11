using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Users;

public class UpdateUserRoleRequest
{
    [Required]
    public string Role { get; set; } = string.Empty;
}
