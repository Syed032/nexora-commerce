using System.ComponentModel.DataAnnotations;

namespace SecureOrdering.Api.Dtos.Products;

public class CreateProductReviewRequest
{
    [Range(1, 5)]
    public int Rating { get; set; }

    [Required]
    [StringLength(600, MinimumLength = 8)]
    public string Comment { get; set; } = string.Empty;
}
