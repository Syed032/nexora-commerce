using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Admin;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Dtos.Users;
using SecureOrdering.Api.Enums;
using SecureOrdering.Api.Security;
using SecureOrdering.Api.Services;
using System.Text;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Route("api/admin")]
public partial class AdminController(
    ApplicationDbContext dbContext,
    DemoProductImportService demoProductImportService) : ControllerBase
{
    [Authorize(Policy = AppPermissions.ReportsView)]
    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardSummaryResponse>> GetDashboard()
    {
        var response = new DashboardSummaryResponse
        {
            TotalUsers = await dbContext.Users.CountAsync(),
            TotalProducts = await dbContext.Products.CountAsync(),
            LowStockProducts = await dbContext.Products.CountAsync(product => product.StockQuantity < 10),
            TotalOrders = await dbContext.Orders.CountAsync(),
            Revenue = await dbContext.Orders.SumAsync(order => (decimal?)order.TotalAmount) ?? 0
        };

        return Ok(response);
    }

    [Authorize(Policy = AppPermissions.UsersManage)]
    [HttpGet("users")]
    public async Task<ActionResult<IReadOnlyCollection<UserSummary>>> GetUsers()
    {
        var users = await dbContext.Users
            .AsNoTracking()
            .OrderByDescending(user => user.CreatedAtUtc)
            .Select(user => new UserSummary
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString(),
                CreatedAtUtc = user.CreatedAtUtc,
                Permissions = AppPermissions.ForRole(user.Role)
            })
            .ToListAsync();

        return Ok(users);
    }

    [Authorize(Policy = AppPermissions.UsersManage)]
    [HttpPut("users/{userId:guid}/role")]
    public async Task<ActionResult<UserSummary>> UpdateUserRole(Guid userId, UpdateUserRoleRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var user = await dbContext.Users.SingleOrDefaultAsync(item => item.Id == userId)
                   ?? throw new KeyNotFoundException("User not found.");

        if (!Enum.TryParse<UserRole>(request.Role, true, out var parsedRole))
        {
            throw new InvalidOperationException("Unknown user role.");
        }

        user.Role = parsedRole;
        await dbContext.SaveChangesAsync();

        return Ok(new UserSummary
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role.ToString(),
            CreatedAtUtc = user.CreatedAtUtc,
            Permissions = AppPermissions.ForRole(user.Role)
        });
    }

    [Authorize(Policy = AppPermissions.ProductsWrite)]
    [HttpPost("products/import-demo")]
    public async Task<ActionResult<DemoImportResponse>> ImportDemoProducts([FromQuery] int limit = 0)
    {
        var response = await demoProductImportService.ImportAsync(limit);

        if (response.Message == DemoProductImportService.DummyJsonErrorMessage)
        {
            return BadRequest(new { response.Message });
        }

        return Ok(response);
    }

    [Authorize(Policy = AppPermissions.OrdersManage)]
    [HttpGet("orders/export")]
    public async Task<IActionResult> ExportOrders()
    {
        var orders = await dbContext.Orders
            .AsNoTracking()
            .Include(order => order.User)
            .OrderByDescending(order => order.PlacedAtUtc)
            .ToListAsync();

        var csv = new StringBuilder();
        csv.AppendLine("OrderNumber,CustomerName,CustomerEmail,Status,OriginalAmount,TotalAmount,PaymentMethod,PlacedAtUtc");

        foreach (var order in orders)
        {
            csv.AppendLine(string.Join(",",
            [
                EscapeCsv(order.OrderNumber),
                EscapeCsv(order.User.FullName),
                EscapeCsv(order.User.Email),
                EscapeCsv(order.Status.ToString()),
                order.OriginalAmount.ToString("0.00"),
                order.TotalAmount.ToString("0.00"),
                EscapeCsv(order.PaymentMethod),
                EscapeCsv(order.PlacedAtUtc.ToString("O"))
            ]));
        }

        return File(Encoding.UTF8.GetBytes(csv.ToString()), "text/csv", $"orders-{DateTime.UtcNow:yyyyMMddHHmmss}.csv");
    }

    private static string EscapeCsv(string value)
    {
        var escaped = value.Replace("\"", "\"\"");
        return $"\"{escaped}\"";
    }
}
