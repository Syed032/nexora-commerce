using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Admin;
using SecureOrdering.Api.Entities;

namespace SecureOrdering.Api.Services;

public class DemoProductImportService(
    ApplicationDbContext dbContext,
    IHttpClientFactory httpClientFactory)
{
    private const int DefaultImportLimit = 24;
    public const string DummyJsonErrorMessage = "DummyJSON API failed. Please try again later.";

    public async Task<DemoImportResponse> ImportAsync(int limit, CancellationToken cancellationToken = default)
    {
        var productLimit = GetSafeLimit(limit);

        // Step 1: Call DummyJSON and read products from the API response.
        var dummyProducts = await GetProductsFromDummyJsonAsync(productLimit, cancellationToken);

        if (dummyProducts is null)
        {
            return new DemoImportResponse
            {
                Message = DummyJsonErrorMessage
            };
        }

        // Step 2: Load existing slugs so we do not insert duplicate products.
        var existingSlugs = await dbContext.Products
            .Select(product => product.Slug)
            .ToListAsync(cancellationToken);

        var knownSlugs = existingSlugs.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var importedCount = 0;
        var skippedCount = 0;

        // Step 3: Convert each DummyJSON product into our Product entity.
        foreach (var dummyProduct in dummyProducts)
        {
            var slug = CreateSlug(dummyProduct.Title);

            if (knownSlugs.Contains(slug))
            {
                skippedCount++;
                continue;
            }

            dbContext.Products.Add(new Product
            {
                Name = dummyProduct.Title.Trim(),
                Slug = slug,
                Description = dummyProduct.Description.Trim(),
                Category = dummyProduct.Category.Trim(),
                Brand = string.IsNullOrWhiteSpace(dummyProduct.Brand) ? "Demo Brand" : dummyProduct.Brand.Trim(),
                Price = Math.Max(dummyProduct.Price * 85, 99),
                Rating = Math.Clamp(dummyProduct.Rating, 0, 5),
                StockQuantity = Math.Max(dummyProduct.Stock, 1),
                ImageUrl = GetImageUrl(dummyProduct),
                IsActive = true
            });

            knownSlugs.Add(slug);
            importedCount++;
        }

        // Step 4: Save only when new products were added.
        if (importedCount > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        return new DemoImportResponse
        {
            Message = $"Imported {importedCount} products. Skipped {skippedCount} duplicates.",
            ImportedCount = importedCount,
            SkippedCount = skippedCount
        };
    }

    private async Task<List<DemoProductItem>?> GetProductsFromDummyJsonAsync(
        int productLimit,
        CancellationToken cancellationToken)
    {
        var client = httpClientFactory.CreateClient();
        var url = $"https://dummyjson.com/products?limit={productLimit}";

        try
        {
            var response = await client.GetFromJsonAsync<DemoProductsApiResponse>(url, cancellationToken);
            return response?.Products ?? [];
        }
        catch
        {
            return null;
        }
    }

    private static int GetSafeLimit(int limit)
    {
        return limit <= 0 ? DefaultImportLimit : Math.Clamp(limit, 1, 100);
    }

    private static string GetImageUrl(DemoProductItem product)
    {
        return product.Thumbnail
               ?? product.Images?.FirstOrDefault()
               ?? "https://dummyjson.com/image/400x300";
    }

    private static string CreateSlug(string title)
    {
        var cleanTitle = title.Trim().ToLowerInvariant();
        var slugCharacters = cleanTitle
            .Select(character => char.IsLetterOrDigit(character) ? character : '-')
            .ToArray();

        var slug = string.Join(
            "-",
            new string(slugCharacters).Split('-', StringSplitOptions.RemoveEmptyEntries));

        return string.IsNullOrWhiteSpace(slug) ? Guid.NewGuid().ToString("N") : slug;
    }
}
