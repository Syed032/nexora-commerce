using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Products;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Extensions;
using SecureOrdering.Api.Security;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Authorize(Policy = AppPermissions.WishlistManage)]
[Route("api/wishlist")]
public class WishlistController(ApplicationDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyCollection<ProductResponse>>> GetWishlist()
    {
        var userId = User.GetUserId();
        var products = await dbContext.WishlistItems
            .AsNoTracking()
            .Where(item => item.UserId == userId && item.Product.IsActive)
            .OrderByDescending(item => item.CreatedAtUtc)
            .Select(item => item.Product)
            .ToListAsync();

        if (products.Count == 0)
        {
            return Ok(Array.Empty<ProductResponse>());
        }

        var productIds = products.Select(product => product.Id).ToList();
        var reviewStats = await dbContext.ProductReviews
            .AsNoTracking()
            .Where(review => productIds.Contains(review.ProductId))
            .GroupBy(review => review.ProductId)
            .Select(group => new
            {
                ProductId = group.Key,
                ReviewCount = group.Count(),
                AverageRating = group.Average(review => (decimal)review.Rating)
            })
            .ToListAsync();

        var reviewLookup = reviewStats.ToDictionary(
            item => item.ProductId,
            item => new ReviewStat(item.ReviewCount, item.AverageRating));

        var response = products.Select(product => new ProductResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            Category = product.Category,
            Brand = product.Brand,
            Price = product.Price,
            Rating = decimal.Round(reviewLookup.TryGetValue(product.Id, out var reviewStat) ? reviewStat.AverageRating : product.Rating, 1),
            StockQuantity = product.StockQuantity,
            ImageUrl = product.ImageUrl,
            IsActive = product.IsActive,
            ReviewCount = reviewLookup.TryGetValue(product.Id, out reviewStat) ? reviewStat.ReviewCount : 0,
            IsWishlisted = true,
            CanReview = false,
            Reviews = []
        }).ToList();

        return Ok(response);
    }

    [HttpPost("{productId:guid}")]
    public async Task<IActionResult> AddToWishlist(Guid productId)
    {
        var userId = User.GetUserId();
        var productExists = await dbContext.Products.AnyAsync(product => product.Id == productId && product.IsActive);

        if (!productExists)
        {
            throw new KeyNotFoundException("Product not found.");
        }

        var exists = await dbContext.WishlistItems
            .AnyAsync(item => item.UserId == userId && item.ProductId == productId);

        if (!exists)
        {
            dbContext.WishlistItems.Add(new WishlistItem
            {
                UserId = userId,
                ProductId = productId
            });
            await dbContext.SaveChangesAsync();
        }

        return NoContent();
    }

    [HttpDelete("{productId:guid}")]
    public async Task<IActionResult> RemoveFromWishlist(Guid productId)
    {
        var userId = User.GetUserId();
        var wishlistItem = await dbContext.WishlistItems
            .SingleOrDefaultAsync(item => item.UserId == userId && item.ProductId == productId);

        if (wishlistItem is not null)
        {
            dbContext.WishlistItems.Remove(wishlistItem);
            await dbContext.SaveChangesAsync();
        }

        return NoContent();
    }

    private sealed record ReviewStat(int ReviewCount, decimal AverageRating);
}
