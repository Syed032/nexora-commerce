using SecureOrdering.Api.Enums;

namespace SecureOrdering.Api.Security;

public static class AppPermissions
{
    public const string ProductsRead = "products.read";
    public const string ProductsWrite = "products.write";
    public const string CartManage = "cart.manage";
    public const string WishlistManage = "wishlist.manage";
    public const string CheckoutCreate = "checkout.create";
    public const string OrdersRead = "orders.read";
    public const string OrdersManage = "orders.manage";
    public const string ReviewsWrite = "reviews.write";
    public const string UsersManage = "users.manage";
    public const string ReportsView = "reports.view";

    public static IReadOnlyCollection<string> All { get; } =
    [
        ProductsRead,
        ProductsWrite,
        CartManage,
        WishlistManage,
        CheckoutCreate,
        OrdersRead,
        OrdersManage,
        ReviewsWrite,
        UsersManage,
        ReportsView
    ];

    public static IReadOnlyCollection<string> ForRole(UserRole role)
    {
        return role switch
        {
            UserRole.Admin =>
            [
                ProductsRead,
                ProductsWrite,
                OrdersRead,
                OrdersManage,
                ReviewsWrite,
                UsersManage,
                ReportsView
            ],
            UserRole.Customer =>
            [
                ProductsRead,
                CartManage,
                WishlistManage,
                CheckoutCreate,
                OrdersRead,
                ReviewsWrite
            ],
            _ => []
        };
    }
}
