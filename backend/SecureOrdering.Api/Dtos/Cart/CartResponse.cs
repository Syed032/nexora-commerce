namespace SecureOrdering.Api.Dtos.Cart;

public class CartResponse
{
    public IReadOnlyCollection<CartItemResponse> Items { get; set; } = Array.Empty<CartItemResponse>();
    public decimal GrandTotal { get; set; }
    public int TotalItems { get; set; }
}
