namespace SecureOrdering.Api.Enums;

public enum OrderStatus
{
    OrderTaken = 1,
    Processing = 2,
    Shipped = 3,
    OutForDelivery = 4,
    Delivered = 5,
    Cancelled = 6,
    Packed = 7,
    Refunded = 8
}
