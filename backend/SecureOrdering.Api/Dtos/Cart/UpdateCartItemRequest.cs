using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Cart;

public class UpdateCartItemRequest
{
    [Range(1, 20)]
    public int Quantity { get; set; }
}
