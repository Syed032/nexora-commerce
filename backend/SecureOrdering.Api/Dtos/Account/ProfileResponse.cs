namespace SecureOrdering.Api.Dtos.Account;

public class ProfileResponse
{
    public Guid Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public IReadOnlyCollection<AddressResponse> Addresses { get; set; } = [];
}
