namespace SecureOrdering.Api.Enums;

public enum OrderStatus
{
    OrderConfirmed = 1,
    Packing = 2,
    Dispatched = 3,
    OutForDelivery = 4,
    Delivered = 5,
    Cancelled = 6,
    Packed = 7,
    Refunded = 8,
    PaymentPending = 9,
    Finished = 10
}
