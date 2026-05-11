using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Products;

public class ProductRequest
{
    [Required, MaxLength(140)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(240)]
    public string Description { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Category { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Brand { get; set; } = string.Empty;

    [Range(1, 1000000)]
    public decimal Price { get; set; }

    [Range(0, 5)]
    public decimal Rating { get; set; }

    [Range(0, 100000)]
    public int StockQuantity { get; set; }

    [Required, Url]
    public string ImageUrl { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}
