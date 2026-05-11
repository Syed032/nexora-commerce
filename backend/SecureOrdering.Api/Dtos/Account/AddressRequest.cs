using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Account;

public class AddressRequest
{
    [Required, MaxLength(60)]
    public string Label { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string RecipientName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string PhoneNumber { get; set; } = string.Empty;

    [Required, MaxLength(160)]
    public string Line1 { get; set; } = string.Empty;

    [MaxLength(160)]
    public string? Line2 { get; set; }

    [Required, MaxLength(80)]
    public string City { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string State { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string PostalCode { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Country { get; set; } = "India";

    public bool IsDefault { get; set; }
}
