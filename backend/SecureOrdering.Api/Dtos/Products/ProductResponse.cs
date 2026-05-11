namespace SecureOrdering.Api.Dtos.Products;

public class ProductResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal Rating { get; set; }
    public int StockQuantity { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public int ReviewCount { get; set; }
    public bool IsWishlisted { get; set; }
    public bool CanReview { get; set; }
    public IReadOnlyCollection<ProductReviewResponse> Reviews { get; set; } = [];
}
