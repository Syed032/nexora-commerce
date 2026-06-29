using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Common;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Products;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Enums;
using SecureOrdering.Api.Extensions;
using SecureOrdering.Api.Security;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController(
    ApplicationDbContext dbContext,
    IWebHostEnvironment environment) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductResponse>>> GetProducts([FromQuery] ProductQuery query)
    {
        var productsQuery = dbContext.Products
            .AsNoTracking()
            .Where(product => product.IsActive);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim().ToLowerInvariant();
            productsQuery = productsQuery.Where(product =>
                product.Name.ToLower().Contains(search) ||
                product.Description.ToLower().Contains(search) ||
                product.Brand.ToLower().Contains(search));
        }

        if (!string.IsNullOrWhiteSpace(query.Category))
        {
            var category = query.Category.Trim().ToLowerInvariant();
            var mappedCategories = MapStoreCategories(category);
            productsQuery = productsQuery.Where(product => mappedCategories.Contains(product.Category.ToLower()));
        }

        if (query.MinPrice.HasValue)
        {
            productsQuery = productsQuery.Where(product => product.Price >= query.MinPrice.Value);
        }

        if (query.MaxPrice.HasValue)
        {
            productsQuery = productsQuery.Where(product => product.Price <= query.MaxPrice.Value);
        }

        if (query.InStockOnly)
        {
            productsQuery = productsQuery.Where(product => product.StockQuantity > 0);
        }

        var totalCount = await productsQuery.CountAsync();
        var pageNumber = Math.Max(1, query.PageNumber);
        var pageSize = Math.Clamp(query.PageSize, 1, 24);

        productsQuery = ApplySorting(productsQuery, query.SortBy);

        var products = await productsQuery
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var items = await BuildProductResponsesAsync(products, TryGetCurrentUserId());

        return Ok(new PagedResult<ProductResponse>
        {
            Items = items,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalCount
        });
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductResponse>> GetProduct(Guid id)
    {
        var product = await dbContext.Products
                          .AsNoTracking()
                          .SingleOrDefaultAsync(item => item.Id == id && item.IsActive)
                      ?? throw new KeyNotFoundException("Product not found.");

        return Ok(await BuildProductDetailResponseAsync(product, TryGetCurrentUserId()));
    }

    [Authorize(Policy = AppPermissions.ReviewsWrite)]
    [HttpPost("{id:guid}/reviews")]
    public async Task<ActionResult<ProductResponse>> CreateReview(Guid id, CreateProductReviewRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        var product = await dbContext.Products.SingleOrDefaultAsync(item => item.Id == id && item.IsActive)
                      ?? throw new KeyNotFoundException("Product not found.");

        var hasReviewablePurchase = await HasReviewablePurchaseAsync(userId, id);

        if (!hasReviewablePurchase)
        {
            throw new InvalidOperationException("You can review a product only after it is delivered or finished.");
        }

        var existingReview = await dbContext.ProductReviews
            .SingleOrDefaultAsync(review => review.ProductId == id && review.UserId == userId);

        if (existingReview is null)
        {
            dbContext.ProductReviews.Add(new ProductReview
            {
                ProductId = id,
                UserId = userId,
                Rating = request.Rating,
                Comment = request.Comment.Trim()
            });
        }
        else
        {
            existingReview.Rating = request.Rating;
            existingReview.Comment = request.Comment.Trim();
            existingReview.UpdatedAtUtc = DateTime.UtcNow;
        }

        await dbContext.SaveChangesAsync();

        var refreshedProduct = await dbContext.Products
            .AsNoTracking()
            .SingleAsync(item => item.Id == id);

        return Ok(await BuildProductDetailResponseAsync(refreshedProduct, userId));
    }

    [Authorize(Policy = AppPermissions.ProductsWrite)]
    [HttpPost("upload-image")]
    [RequestSizeLimit(5_000_000)]
    public async Task<ActionResult<ImageUploadResponse>> UploadImage(IFormFile? file)
    {
        if (file is null || file.Length == 0)
        {
            throw new InvalidOperationException("Please select an image file to upload.");
        }

        var allowedTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        };

        if (!allowedTypes.Contains(file.ContentType))
        {
            throw new InvalidOperationException("Only JPG, PNG, WEBP, and GIF images are supported.");
        }

        var uploadsDirectory = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "uploads", "products");
        Directory.CreateDirectory(uploadsDirectory);

        var extension = Path.GetExtension(file.FileName);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadsDirectory, fileName);

        await using (var stream = System.IO.File.Create(filePath))
        {
            await file.CopyToAsync(stream);
        }

        var imageUrl = $"{Request.Scheme}://{Request.Host}/uploads/products/{fileName}";

        return Ok(new ImageUploadResponse
        {
            ImageUrl = imageUrl,
            FileName = fileName
        });
    }

    [Authorize(Policy = AppPermissions.ProductsWrite)]
    [HttpPost]
    public async Task<ActionResult<ProductResponse>> CreateProduct(ProductRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var product = new Product
        {
            Name = request.Name.Trim(),
            Slug = await GenerateUniqueSlugAsync(request.Name.Trim()),
            Description = request.Description.Trim(),
            Category = request.Category.Trim().ToLowerInvariant(),
            Brand = request.Brand.Trim(),
            Price = request.Price,
            Rating = request.Rating,
            StockQuantity = request.StockQuantity,
            ImageUrl = request.ImageUrl.Trim(),
            IsActive = request.IsActive
        };

        dbContext.Products.Add(product);
        await dbContext.SaveChangesAsync();

        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, await BuildProductDetailResponseAsync(product, null));
    }

    [Authorize(Policy = AppPermissions.ProductsWrite)]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProductResponse>> UpdateProduct(Guid id, ProductRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var product = await dbContext.Products.SingleOrDefaultAsync(item => item.Id == id)
                      ?? throw new KeyNotFoundException("Product not found.");

        product.Name = request.Name.Trim();
        product.Slug = await GenerateUniqueSlugAsync(request.Name.Trim(), product.Id);
        product.Description = request.Description.Trim();
        product.Category = request.Category.Trim().ToLowerInvariant();
        product.Brand = request.Brand.Trim();
        product.Price = request.Price;
        product.Rating = request.Rating;
        product.StockQuantity = request.StockQuantity;
        product.ImageUrl = request.ImageUrl.Trim();
        product.IsActive = request.IsActive;
        product.UpdatedAtUtc = DateTime.UtcNow;

        await dbContext.SaveChangesAsync();

        return Ok(await BuildProductDetailResponseAsync(product, TryGetCurrentUserId()));
    }

    [Authorize(Policy = AppPermissions.ProductsWrite)]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteProduct(Guid id)
    {
        var product = await dbContext.Products.SingleOrDefaultAsync(item => item.Id == id)
                      ?? throw new KeyNotFoundException("Product not found.");

        product.IsActive = false;
        product.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();

        return NoContent();
    }

    private Guid? TryGetCurrentUserId()
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            return null;
        }

        return User.GetUserId();
    }

    private async Task<List<ProductResponse>> BuildProductResponsesAsync(IReadOnlyCollection<Product> products, Guid? currentUserId)
    {
        if (products.Count == 0)
        {
            return [];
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

        var wishlistedProductIds = currentUserId.HasValue
            ? await dbContext.WishlistItems
                .AsNoTracking()
                .Where(item => item.UserId == currentUserId.Value && productIds.Contains(item.ProductId))
                .Select(item => item.ProductId)
                .ToListAsync()
            : [];

        var wishlistedSet = wishlistedProductIds.ToHashSet();

        return products.Select(product => ToResponse(
                product,
                reviewLookup.TryGetValue(product.Id, out var reviewStat)
                    ? reviewStat
                    : null,
                wishlistedSet.Contains(product.Id)))
            .ToList();
    }

    private async Task<ProductResponse> BuildProductDetailResponseAsync(Product product, Guid? currentUserId)
    {
        var reviews = await dbContext.ProductReviews
            .AsNoTracking()
            .Where(review => review.ProductId == product.Id)
            .OrderByDescending(review => review.UpdatedAtUtc ?? review.CreatedAtUtc)
            .Select(review => new ProductReviewResponse
            {
                Id = review.Id,
                ReviewerName = review.User.FullName,
                Rating = review.Rating,
                Comment = review.Comment,
                CreatedAtUtc = review.UpdatedAtUtc ?? review.CreatedAtUtc,
                IsVerifiedPurchase = true
            })
            .ToListAsync();

        var isWishlisted = currentUserId.HasValue && await dbContext.WishlistItems
            .AsNoTracking()
            .AnyAsync(item => item.UserId == currentUserId.Value && item.ProductId == product.Id);

        var canReview = currentUserId.HasValue && await HasReviewablePurchaseAsync(currentUserId.Value, product.Id);

        var reviewStat = reviews.Count > 0
            ? new ReviewStat(reviews.Count, reviews.Average(review => (decimal)review.Rating))
            : null;

        return ToResponse(product, reviewStat, isWishlisted, canReview, reviews);
    }

    private static ProductResponse ToResponse(
        Product product,
        ReviewStat? reviewStat,
        bool isWishlisted,
        bool canReview = false,
        IReadOnlyCollection<ProductReviewResponse>? reviews = null)
    {
        return new ProductResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            Category = product.Category,
            Brand = product.Brand,
            Price = product.Price,
            Rating = decimal.Round(reviewStat?.AverageRating ?? product.Rating, 1),
            StockQuantity = product.StockQuantity,
            ImageUrl = product.ImageUrl,
            IsActive = product.IsActive,
            ReviewCount = reviewStat?.ReviewCount ?? 0,
            IsWishlisted = isWishlisted,
            CanReview = canReview,
            Reviews = reviews ?? []
        };
    }

    private async Task<bool> HasReviewablePurchaseAsync(Guid userId, Guid productId)
    {
        var purchasedOrderStatuses = await dbContext.Orders
            .AsNoTracking()
            .Where(order => order.UserId == userId && order.Items.Any(item => item.ProductId == productId))
            .Select(order => order.Status)
            .ToListAsync();

        return purchasedOrderStatuses.Any(IsReviewableOrderStatus);
    }

    private static bool IsReviewableOrderStatus(OrderStatus status)
    {
        var normalizedStatus = NormalizeInternalStatus(status);
        return normalizedStatus is OrderStatus.Delivered or OrderStatus.Finished;
    }

    private static OrderStatus NormalizeInternalStatus(OrderStatus status)
    {
        return (int)status switch
        {
            1 => OrderStatus.OrderConfirmed,
            2 => OrderStatus.Packing,
            3 => OrderStatus.Dispatched,
            4 => OrderStatus.Dispatched,
            5 => OrderStatus.Delivered,
            6 => OrderStatus.Cancelled,
            7 => OrderStatus.Dispatched,
            8 => OrderStatus.Cancelled,
            9 => OrderStatus.PaymentPending,
            10 => OrderStatus.Finished,
            _ => OrderStatus.OrderConfirmed
        };
    }

    private async Task<string> GenerateUniqueSlugAsync(string name, Guid? excludeProductId = null)
    {
        var baseSlug = string.Join(
            "-",
            name.Trim()
                .ToLowerInvariant()
                .Split(' ', StringSplitOptions.RemoveEmptyEntries));

        if (string.IsNullOrWhiteSpace(baseSlug))
        {
            baseSlug = $"product-{Guid.NewGuid():N}";
        }

        var slug = baseSlug;
        var suffix = 2;

        while (await dbContext.Products.AnyAsync(product =>
                   product.Slug == slug && (!excludeProductId.HasValue || product.Id != excludeProductId.Value)))
        {
            slug = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return slug;
    }

    private static List<string> MapStoreCategories(string category)
    {
        return category switch
        {
            "personal-care" => ["personal-care", "beauty", "fragrances", "skin-care"],
            "house-items" => ["house-items", "furniture", "home-decoration"],
            "kitchen" => ["kitchen", "groceries"],
            "electronics" => ["electronics", "smartphones", "laptops", "tablets"],
            "men" => ["men", "mens", "mens-shirts"],
            "mens" => ["men", "mens", "mens-shirts"],
            "women" => ["women", "womens-dresses", "tops"],
            "shoes" => ["shoes", "mens-shoes", "womens-shoes"],
            "watches" => ["watches", "mens-watches", "womens-watches"],
            "bags" => ["bags", "womens-bags"],
            "sports" => ["sports", "sports-accessories", "fitness"],
            "accessories" => ["accessories", "mobile-accessories", "sunglasses"],
            "clothes" => ["clothes", "mens-shirts", "mens-shoes", "mens-watches", "womens-dresses", "womens-shoes", "tops", "womens-bags", "womens-jewellery", "womens-watches"],
            "baby" => ["baby", "baby-care"],
            _ => [category]
        };
    }

    private static IQueryable<Product> ApplySorting(IQueryable<Product> productsQuery, string? sortBy)
    {
        return sortBy?.Trim().ToLowerInvariant() switch
        {
            "price-asc" => productsQuery.OrderBy(product => product.Price).ThenBy(product => product.Name),
            "price-desc" => productsQuery.OrderByDescending(product => product.Price).ThenBy(product => product.Name),
            "rating-desc" => productsQuery.OrderByDescending(product => product.Rating).ThenBy(product => product.Name),
            "newest" => productsQuery.OrderByDescending(product => product.CreatedAtUtc).ThenBy(product => product.Name),
            _ => productsQuery.OrderBy(product => product.Category).ThenBy(product => product.Name)
        };
    }

    private sealed record ReviewStat(int ReviewCount, decimal AverageRating);
}
