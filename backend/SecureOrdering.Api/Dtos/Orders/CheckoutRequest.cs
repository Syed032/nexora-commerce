using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Orders;

public class CheckoutRequest
{
    [MaxLength(240)]
    public string ShippingAddress { get; set; } = string.Empty;

    public Guid? AddressId { get; set; }

    [Required, MaxLength(60)]
    public string PaymentMethod { get; set; } = string.Empty;
}
