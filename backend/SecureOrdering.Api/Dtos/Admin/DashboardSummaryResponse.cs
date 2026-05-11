namespace SecureOrdering.Api.Dtos.Admin;

public class DashboardSummaryResponse
{
    public int TotalUsers { get; set; }
    public int TotalProducts { get; set; }
    public int LowStockProducts { get; set; }
    public int TotalOrders { get; set; }
    public decimal Revenue { get; set; }
}
