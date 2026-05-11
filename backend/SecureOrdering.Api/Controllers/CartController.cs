using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Cart;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Extensions;
using SecureOrdering.Api.Security;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Authorize(Policy = AppPermissions.CartManage)]
[Route("api/cart")]
public class CartController(ApplicationDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CartResponse>> GetCart()
    {
        var userId = User.GetUserId();
        return Ok(await BuildCartAsync(userId));
    }

    [HttpPost]
    public async Task<ActionResult<CartResponse>> AddToCart(AddToCartRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        var product = await dbContext.Products.SingleOrDefaultAsync(item => item.Id == request.ProductId && item.IsActive)
                      ?? throw new KeyNotFoundException("Product not found.");

        var existingQuantity = await dbContext.CartItems
            .Where(item => item.UserId == userId && item.ProductId == request.ProductId)
            .Select(item => item.Quantity)
            .SingleOrDefaultAsync();

        if (product.StockQuantity < existingQuantity + request.Quantity)
        {
            throw new InvalidOperationException("Requested quantity is not available in stock.");
        }

        var cartItem = await dbContext.CartItems.SingleOrDefaultAsync(item => item.UserId == userId && item.ProductId == request.ProductId);
        if (cartItem is null)
        {
            cartItem = new CartItem
            {
                UserId = userId,
                ProductId = product.Id,
                Quantity = request.Quantity,
                UnitPrice = product.Price
            };
            dbContext.CartItems.Add(cartItem);
        }
        else
        {
            cartItem.Quantity += request.Quantity;
        }

        await dbContext.SaveChangesAsync();
        return Ok(await BuildCartAsync(userId));
    }

    [HttpPut("{cartItemId:guid}")]
    public async Task<ActionResult<CartResponse>> UpdateCartItem(Guid cartItemId, UpdateCartItemRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }


        var userId = User.GetUserId();
        var cartItem = await dbContext.CartItems
            .Include(item => item.Product)
            .SingleOrDefaultAsync(item => item.Id == cartItemId && item.UserId == userId)
            ?? throw new KeyNotFoundException("Cart item not found.");

        if (cartItem.Product.StockQuantity < request.Quantity)
        {
            throw new InvalidOperationException("Requested quantity exceeds current stock.");
        }

        cartItem.Quantity = request.Quantity;
        await dbContext.SaveChangesAsync();

        return Ok(await BuildCartAsync(userId));
    }

    [HttpDelete("{cartItemId:guid}")]
    public async Task<ActionResult<CartResponse>> RemoveCartItem(Guid cartItemId)
    {
        var userId = User.GetUserId();
        var cartItem = await dbContext.CartItems.SingleOrDefaultAsync(item => item.Id == cartItemId && item.UserId == userId)
                      ?? throw new KeyNotFoundException("Cart item not found.");

        dbContext.CartItems.Remove(cartItem);
        await dbContext.SaveChangesAsync();

        return Ok(await BuildCartAsync(userId));
    }

    private async Task<CartResponse> BuildCartAsync(Guid userId)
    {
        var items = await dbContext.CartItems
            .AsNoTracking()
            .Include(item => item.Product)
            .Where(item => item.UserId == userId)
            .Select(item => new CartItemResponse
            {
                Id = item.Id,
                ProductId = item.ProductId,
                Name = item.Product.Name,
                ImageUrl = item.Product.ImageUrl,
                UnitPrice = item.UnitPrice,
                Quantity = item.Quantity,
                LineTotal = item.Quantity * item.UnitPrice
            })
            .ToListAsync();

        return new CartResponse
        {
            Items = items,
            TotalItems = items.Sum(item => item.Quantity),
            GrandTotal = items.Sum(item => item.LineTotal)
        };

        


    }
}
