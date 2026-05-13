namespace SecureOrdering.Api.Dtos.Orders;

public class OrderResponse
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string OrderNumber { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string InternalStatus { get; set; } = string.Empty;
    public string CustomerStatus { get; set; } = string.Empty;
    public string InternalStatusTone { get; set; } = string.Empty;
    public string CustomerStatusTone { get; set; } = string.Empty;
    public int CustomerCurrentStepIndex { get; set; }
    public bool ShowCustomerTracker { get; set; }
    public IReadOnlyCollection<string> CustomerFlow { get; set; } = Array.Empty<string>();
    public IReadOnlyCollection<string> AllowedNextInternalStatuses { get; set; } = Array.Empty<string>();
    public decimal OriginalAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string ShippingAddress { get; set; } = string.Empty;
    public string PaymentMethod { get; set; } = string.Empty;
    public DateTime PlacedAtUtc { get; set; }
    public DateTime? EstimatedDeliveryUtc { get; set; }
    public IReadOnlyCollection<OrderItemResponse> Items { get; set; } = Array.Empty<OrderItemResponse>();
}
