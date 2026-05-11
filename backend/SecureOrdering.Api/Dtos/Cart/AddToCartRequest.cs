using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Cart;

public class AddToCartRequest
{
    [Required]
    public Guid ProductId { get; set; }

    [Range(1, 20)]
    public int Quantity { get; set; } = 1;
}
