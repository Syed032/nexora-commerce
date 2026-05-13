using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Orders;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Enums;
using SecureOrdering.Api.Extensions;
using SecureOrdering.Api.Security;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(ApplicationDbContext dbContext) : ControllerBase
{
    private static readonly IReadOnlyList<OrderStatus> OnlineFlow =
    [
        OrderStatus.PaymentPending,
        OrderStatus.OrderConfirmed,
        OrderStatus.Packing,
        OrderStatus.Dispatched,
        OrderStatus.Delivered,
        OrderStatus.Finished
    ];

    private static readonly IReadOnlyList<OrderStatus> CashOnDeliveryFlow =
    [
        OrderStatus.OrderConfirmed,
        OrderStatus.Packing,
        OrderStatus.Dispatched,
        OrderStatus.Delivered,
        OrderStatus.Finished
    ];

    private static readonly IReadOnlyDictionary<OrderStatus, string> CustomerStatusMap =
        new Dictionary<OrderStatus, string>
        {
            [OrderStatus.PaymentPending] = "Awaiting Payment",
            [OrderStatus.OrderConfirmed] = "Order Placed",
            [OrderStatus.Packing] = "Preparing for Shipping",
            [OrderStatus.Dispatched] = "Shipped",
            [OrderStatus.Delivered] = "Delivered",
            [OrderStatus.Finished] = "Finished",
            [OrderStatus.Cancelled] = "Cancelled"
        };

    private static readonly IReadOnlyDictionary<OrderStatus, string> StatusToneMap =
        new Dictionary<OrderStatus, string>
        {
            [OrderStatus.PaymentPending] = "warning",
            [OrderStatus.OrderConfirmed] = "info",
            [OrderStatus.Packing] = "info",
            [OrderStatus.Dispatched] = "info",
            [OrderStatus.Delivered] = "success",
            [OrderStatus.Finished] = "success",
            [OrderStatus.Cancelled] = "danger"
        };

    private static readonly IReadOnlyDictionary<OrderStatus, OrderStatus[]> OnlineTransitions =
        new Dictionary<OrderStatus, OrderStatus[]>
        {
            [OrderStatus.PaymentPending] = [OrderStatus.OrderConfirmed, OrderStatus.Cancelled],
            [OrderStatus.OrderConfirmed] = [OrderStatus.Packing, OrderStatus.Cancelled],
            [OrderStatus.Packing] = [OrderStatus.Dispatched, OrderStatus.Cancelled],
            [OrderStatus.Dispatched] = [OrderStatus.Delivered, OrderStatus.Cancelled],
            [OrderStatus.Delivered] = [OrderStatus.Finished],
            [OrderStatus.Finished] = [],
            [OrderStatus.Cancelled] = []
        };

    private static readonly IReadOnlyDictionary<OrderStatus, OrderStatus[]> CashOnDeliveryTransitions =
        new Dictionary<OrderStatus, OrderStatus[]>
        {
            [OrderStatus.OrderConfirmed] = [OrderStatus.Packing, OrderStatus.Cancelled],
            [OrderStatus.Packing] = [OrderStatus.Dispatched, OrderStatus.Cancelled],
            [OrderStatus.Dispatched] = [OrderStatus.Delivered, OrderStatus.Cancelled],
            [OrderStatus.Delivered] = [OrderStatus.Finished],
            [OrderStatus.Finished] = [],
            [OrderStatus.Cancelled] = []
        };

    [Authorize(Policy = AppPermissions.CheckoutCreate)]
    [HttpPost("checkout")]
    public async Task<ActionResult<OrderResponse>> Checkout(CheckoutRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        await using var transaction = await dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var cartItems = await dbContext.CartItems
            .Include(item => item.Product)
            .Where(item => item.UserId == userId)
            .ToListAsync();

        if (cartItems.Count == 0)
        {
            throw new InvalidOperationException("Your cart is empty.");
        }

        foreach (var cartItem in cartItems)
        {
            if (!cartItem.Product.IsActive)
            {
                throw new InvalidOperationException($"{cartItem.Product.Name} is currently unavailable.");
            }

            if (cartItem.Product.StockQuantity < cartItem.Quantity)
            {
                throw new InvalidOperationException($"Insufficient stock for {cartItem.Product.Name}.");
            }
        }

        string shippingAddress;

        if (request.AddressId.HasValue)
        {
            var savedAddress = await dbContext.UserAddresses
                .SingleOrDefaultAsync(address => address.Id == request.AddressId.Value && address.UserId == userId)
                ?? throw new InvalidOperationException("Selected address was not found.");

            shippingAddress = AccountController.FormatAddress(savedAddress);
        }
        else
        {
            shippingAddress = request.ShippingAddress.Trim();
        }

        if (string.IsNullOrWhiteSpace(shippingAddress))
        {
            throw new InvalidOperationException("Shipping address is required.");
        }

        var order = new Order
        {
            UserId = userId,
            OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}",
            ShippingAddress = shippingAddress,
            PaymentMethod = request.PaymentMethod.Trim(),
            Status = GetInitialStatus(request.PaymentMethod),
            EstimatedDeliveryUtc = DateTime.UtcNow.AddDays(1),
            OriginalAmount = cartItems.Sum(item => item.Quantity * item.UnitPrice),
            Items = cartItems.Select(item => new OrderItem
            {
                ProductId = item.ProductId,
                ProductName = item.Product.Name,
                ProductImageUrl = item.Product.ImageUrl,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice
            }).ToList()
        };

        order.TotalAmount = order.OriginalAmount;

        foreach (var cartItem in cartItems)
        {
            cartItem.Product.StockQuantity -= cartItem.Quantity;
        }

        dbContext.Orders.Add(order);
        dbContext.CartItems.RemoveRange(cartItems);
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(await BuildOrderResponseAsync(order.Id));
    }

    [Authorize(Policy = AppPermissions.OrdersRead)]
    [HttpGet]
    public async Task<ActionResult<IReadOnlyCollection<OrderResponse>>> GetOrders()
    {
        IQueryable<Order> query = dbContext.Orders
            .AsNoTracking()
            .Include(order => order.User)
            .Include(order => order.Items);

        if (!User.IsInRole("Admin"))
        {
            var userId = User.GetUserId();
            query = query.Where(order => order.UserId == userId);
        }

        var orders = await query
            .OrderByDescending(order => order.PlacedAtUtc)
            .ToListAsync();

        return Ok(orders.Select(ToResponse).ToList());
    }

    [Authorize(Policy = AppPermissions.OrdersManage)]
    [HttpPut("{orderId:guid}/status")]
    public async Task<ActionResult<OrderResponse>> UpdateStatus(Guid orderId, UpdateOrderStatusRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var order = await dbContext.Orders
            .Include(item => item.User)
            .Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == orderId)
            ?? throw new KeyNotFoundException("Order not found.");

        if (!TryParseOrderStatus(request.Status, out var parsedStatus))
        {
            throw new InvalidOperationException("Unknown order status.");
        }

        var currentStatus = NormalizeInternalStatus(order.Status);
        var nextStatus = NormalizeInternalStatus(parsedStatus);

        if (nextStatus == currentStatus)
        {
            return Ok(ToResponse(order));
        }

        if (!IsTransitionAllowed(order.PaymentMethod, currentStatus, nextStatus))
        {
            throw new InvalidOperationException(
                $"Cannot move an order from {ToInternalStatusLabel(currentStatus)} to {ToInternalStatusLabel(nextStatus)}.");
        }

        if (nextStatus == OrderStatus.Cancelled)
        {
            await RestoreInventoryAsync(order);
        }

        order.Status = parsedStatus;
        order.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(ToResponse(order));
    }

    [Authorize(Policy = AppPermissions.OrdersRead)]
    [HttpPost("{orderId:guid}/cancel")]
    public async Task<ActionResult<OrderResponse>> CancelOrder(Guid orderId)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var order = await dbContext.Orders
            .Include(item => item.User)
            .Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == orderId)
            ?? throw new KeyNotFoundException("Order not found.");

        if (!User.IsInRole("Admin"))
        {
            var userId = User.GetUserId();
            if (order.UserId != userId)
            {
                throw new UnauthorizedAccessException("You are not allowed to cancel this order.");
            }
        }

        var currentStatus = NormalizeInternalStatus(order.Status);
        if (currentStatus == OrderStatus.Cancelled)
        {
            return Ok(ToResponse(order));
        }

        if (!IsTransitionAllowed(order.PaymentMethod, currentStatus, OrderStatus.Cancelled))
        {
            throw new InvalidOperationException($"Cannot cancel an order that is currently {ToInternalStatusLabel(currentStatus)}.");
        }

        await RestoreInventoryAsync(order);
        order.Status = OrderStatus.Cancelled;
        order.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(ToResponse(order));
    }

    private async Task<OrderResponse> BuildOrderResponseAsync(Guid orderId)
    {
        var order = await dbContext.Orders
            .AsNoTracking()
            .Include(item => item.User)
            .Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == orderId)
            ?? throw new KeyNotFoundException("Order not found.");

        if (order.User is null)
        {
            order.User = await dbContext.Users
                .AsNoTracking()
                .SingleOrDefaultAsync(user => user.Id == order.UserId)
                ?? throw new KeyNotFoundException("Order customer not found.");
        }

        return ToResponse(order);
    }

    private static OrderResponse ToResponse(Order order)
    {
        return new OrderResponse
        {
            Id = order.Id,
            UserId = order.UserId,
            CustomerName = order.User?.FullName ?? string.Empty,
            CustomerEmail = order.User?.Email ?? string.Empty,
            OrderNumber = order.OrderNumber,
            Status = GetCustomerStatus(order.Status),
            InternalStatus = ToInternalStatusLabel(order.Status),
            CustomerStatus = GetCustomerStatus(order.Status),
            InternalStatusTone = GetStatusTone(order.Status),
            CustomerStatusTone = GetStatusTone(order.Status),
            CustomerCurrentStepIndex = GetCustomerCurrentStepIndex(order),
            ShowCustomerTracker = NormalizeInternalStatus(order.Status) != OrderStatus.Cancelled,
            CustomerFlow = GetCustomerFlow(order.PaymentMethod),
            AllowedNextInternalStatuses = GetAllowedTransitions(order)
                .Select(ToInternalStatusLabel)
                .ToList(),
            OriginalAmount = order.OriginalAmount,
            TotalAmount = order.TotalAmount,
            ShippingAddress = order.ShippingAddress,
            PaymentMethod = order.PaymentMethod,
            PlacedAtUtc = order.PlacedAtUtc,
            EstimatedDeliveryUtc = order.EstimatedDeliveryUtc,
            Items = order.Items.Select(item => new OrderItemResponse
            {
                Id = item.Id,
                ProductId = item.ProductId,
                ProductName = item.ProductName,
                ProductImageUrl = item.ProductImageUrl,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice
            }).ToList()
        };
    }

    private static bool IsTransitionAllowed(string paymentMethod, OrderStatus currentStatus, OrderStatus nextStatus)
    {
        return GetTransitionMap(paymentMethod)
            .TryGetValue(currentStatus, out var allowedStatuses) &&
               allowedStatuses.Contains(nextStatus);
    }

    private static bool TryParseOrderStatus(string value, out OrderStatus parsedStatus)
    {
        var normalized = value.Replace(" ", string.Empty, StringComparison.OrdinalIgnoreCase);

        switch (normalized.ToLowerInvariant())
        {
            case "paymentpending":
                parsedStatus = OrderStatus.PaymentPending;
                return true;
            case "orderconfirmed":
            case "ordertaken":
                parsedStatus = OrderStatus.OrderConfirmed;
                return true;
            case "packing":
            case "processing":
                parsedStatus = OrderStatus.Packing;
                return true;
            case "dispatched":
            case "shipped":
            case "packed":
            case "outfordelivery":
                parsedStatus = OrderStatus.Dispatched;
                return true;
            case "delivered":
                parsedStatus = OrderStatus.Delivered;
                return true;
            case "finished":
                parsedStatus = OrderStatus.Finished;
                return true;
            case "cancelled":
            case "refunded":
                parsedStatus = OrderStatus.Cancelled;
                return true;
            default:
                parsedStatus = default;
                return false;
        }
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

    private static OrderStatus GetInitialStatus(string paymentMethod)
    {
        return IsCashOnDelivery(paymentMethod) ? OrderStatus.OrderConfirmed : OrderStatus.PaymentPending;
    }

    private static bool IsCashOnDelivery(string paymentMethod)
    {
        return paymentMethod.Trim().Equals("Cash on Delivery", StringComparison.OrdinalIgnoreCase) ||
               paymentMethod.Trim().Equals("COD", StringComparison.OrdinalIgnoreCase);
    }

    private static IReadOnlyDictionary<OrderStatus, OrderStatus[]> GetTransitionMap(string paymentMethod)
    {
        return IsCashOnDelivery(paymentMethod) ? CashOnDeliveryTransitions : OnlineTransitions;
    }

    private static IReadOnlyList<OrderStatus> GetInternalFlowStatuses(string paymentMethod)
    {
        return IsCashOnDelivery(paymentMethod) ? CashOnDeliveryFlow : OnlineFlow;
    }

    private static IReadOnlyCollection<string> GetCustomerFlow(string paymentMethod)
    {
        return GetInternalFlowStatuses(paymentMethod)
            .Select(GetCustomerStatus)
            .ToList();
    }

    private static string GetCustomerStatus(OrderStatus status)
    {
        var normalizedStatus = NormalizeInternalStatus(status);
        return CustomerStatusMap.TryGetValue(normalizedStatus, out var label)
            ? label
            : "Order Placed";
    }

    private static string ToInternalStatusLabel(OrderStatus status)
    {
        return NormalizeInternalStatus(status).ToString();
    }

    private static string GetStatusTone(OrderStatus status)
    {
        var normalizedStatus = NormalizeInternalStatus(status);
        return StatusToneMap.TryGetValue(normalizedStatus, out var tone)
            ? tone
            : "neutral";
    }

    private static int GetCustomerCurrentStepIndex(Order order)
    {
        var normalizedStatus = NormalizeInternalStatus(order.Status);
        if (normalizedStatus == OrderStatus.Cancelled)
        {
            return -1;
        }

        return GetInternalFlowStatuses(order.PaymentMethod)
            .Select(NormalizeInternalStatus)
            .ToList()
            .FindIndex(status => status == normalizedStatus);
    }

    private static IReadOnlyCollection<OrderStatus> GetAllowedTransitions(Order order)
    {
        var normalizedStatus = NormalizeInternalStatus(order.Status);
        return GetTransitionMap(order.PaymentMethod)
            .TryGetValue(normalizedStatus, out var allowedStatuses)
            ? allowedStatuses
            : [];
    }

    private async Task RestoreInventoryAsync(Order order)
    {
        var productIds = order.Items
            .Select(item => item.ProductId)
            .Distinct()
            .ToList();

        var products = await dbContext.Products
            .Where(product => productIds.Contains(product.Id))
            .ToDictionaryAsync(product => product.Id);

        foreach (var item in order.Items)
        {
            if (products.TryGetValue(item.ProductId, out var product))
            {
                product.StockQuantity += item.Quantity;
                product.UpdatedAtUtc = DateTime.UtcNow;
            }
        }
    }
}
