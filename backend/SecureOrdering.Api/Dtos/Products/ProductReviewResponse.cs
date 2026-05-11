namespace SecureOrdering.Api.Dtos.Products;

public class ProductReviewResponse
{
    public Guid Id { get; set; }
    public string ReviewerName { get; set; } = string.Empty;
    public int Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public bool IsVerifiedPurchase { get; set; }
}
