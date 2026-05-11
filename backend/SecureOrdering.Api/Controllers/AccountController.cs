using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SecureOrdering.Api.Data;
using SecureOrdering.Api.Dtos.Account;
using SecureOrdering.Api.Entities;
using SecureOrdering.Api.Extensions;

namespace SecureOrdering.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/account")]
public class AccountController(ApplicationDbContext dbContext) : ControllerBase
{
    [HttpGet("profile")]
    public async Task<ActionResult<ProfileResponse>> GetProfile()
    {
        var userId = User.GetUserId();
        var user = await dbContext.Users
            .AsNoTracking()
            .Include(item => item.Addresses.OrderByDescending(address => address.IsDefault).ThenBy(address => address.Label))
            .SingleOrDefaultAsync(item => item.Id == userId)
            ?? throw new KeyNotFoundException("User not found.");

        return Ok(ToProfileResponse(user));
    }

    [HttpPut("profile")]
    public async Task<ActionResult<ProfileResponse>> UpdateProfile(UpdateProfileRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        var user = await dbContext.Users
            .Include(item => item.Addresses.OrderByDescending(address => address.IsDefault).ThenBy(address => address.Label))
            .SingleOrDefaultAsync(item => item.Id == userId)
            ?? throw new KeyNotFoundException("User not found.");

        user.FullName = request.FullName.Trim();
        user.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();

        return Ok(ToProfileResponse(user));
    }

    [HttpGet("addresses")]
    public async Task<ActionResult<IReadOnlyCollection<AddressResponse>>> GetAddresses()
    {
        var userId = User.GetUserId();
        var addresses = await dbContext.UserAddresses
            .AsNoTracking()
            .Where(address => address.UserId == userId)
            .OrderByDescending(address => address.IsDefault)
            .ThenBy(address => address.Label)
            .ToListAsync();

        return Ok(addresses.Select(ToAddressResponse).ToList());
    }

    [HttpPost("addresses")]
    public async Task<ActionResult<AddressResponse>> CreateAddress(AddressRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        if (request.IsDefault)
        {
            await ClearDefaultAddressAsync(userId);
        }

        var hasAnyAddress = await dbContext.UserAddresses.AnyAsync(address => address.UserId == userId);
        var address = new UserAddress
        {
            UserId = userId,
            Label = request.Label.Trim(),
            RecipientName = request.RecipientName.Trim(),
            PhoneNumber = request.PhoneNumber.Trim(),
            Line1 = request.Line1.Trim(),
            Line2 = string.IsNullOrWhiteSpace(request.Line2) ? null : request.Line2.Trim(),
            City = request.City.Trim(),
            State = request.State.Trim(),
            PostalCode = request.PostalCode.Trim(),
            Country = request.Country.Trim(),
            IsDefault = request.IsDefault || !hasAnyAddress
        };

        dbContext.UserAddresses.Add(address);
        await dbContext.SaveChangesAsync();

        return Ok(ToAddressResponse(address));
    }

    [HttpPut("addresses/{addressId:guid}")]
    public async Task<ActionResult<AddressResponse>> UpdateAddress(Guid addressId, AddressRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        var address = await dbContext.UserAddresses
            .SingleOrDefaultAsync(item => item.Id == addressId && item.UserId == userId)
            ?? throw new KeyNotFoundException("Address not found.");

        if (request.IsDefault)
        {
            await ClearDefaultAddressAsync(userId, addressId);
        }

        address.Label = request.Label.Trim();
        address.RecipientName = request.RecipientName.Trim();
        address.PhoneNumber = request.PhoneNumber.Trim();
        address.Line1 = request.Line1.Trim();
        address.Line2 = string.IsNullOrWhiteSpace(request.Line2) ? null : request.Line2.Trim();
        address.City = request.City.Trim();
        address.State = request.State.Trim();
        address.PostalCode = request.PostalCode.Trim();
        address.Country = request.Country.Trim();
        address.IsDefault = request.IsDefault;
        address.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();

        return Ok(ToAddressResponse(address));
    }

    [HttpDelete("addresses/{addressId:guid}")]
    public async Task<IActionResult> DeleteAddress(Guid addressId)
    {
        var userId = User.GetUserId();
        var address = await dbContext.UserAddresses
            .SingleOrDefaultAsync(item => item.Id == addressId && item.UserId == userId)
            ?? throw new KeyNotFoundException("Address not found.");

        var wasDefault = address.IsDefault;
        dbContext.UserAddresses.Remove(address);
        await dbContext.SaveChangesAsync();

        if (wasDefault)
        {
            var nextAddress = await dbContext.UserAddresses
                .Where(item => item.UserId == userId)
                .OrderBy(item => item.CreatedAtUtc)
                .FirstOrDefaultAsync();

            if (nextAddress is not null)
            {
                nextAddress.IsDefault = true;
                nextAddress.UpdatedAtUtc = DateTime.UtcNow;
                await dbContext.SaveChangesAsync();
            }
        }

        return NoContent();
    }

    private async Task ClearDefaultAddressAsync(Guid userId, Guid? excludeAddressId = null)
    {
        var existingDefaults = await dbContext.UserAddresses
            .Where(address => address.UserId == userId && address.IsDefault && (!excludeAddressId.HasValue || address.Id != excludeAddressId.Value))
            .ToListAsync();

        foreach (var address in existingDefaults)
        {
            address.IsDefault = false;
            address.UpdatedAtUtc = DateTime.UtcNow;
        }
    }

    private static ProfileResponse ToProfileResponse(AppUser user)
    {
        return new ProfileResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role.ToString(),
            CreatedAtUtc = user.CreatedAtUtc,
            Addresses = user.Addresses.Select(ToAddressResponse).ToList()
        };
    }

    private static AddressResponse ToAddressResponse(UserAddress address)
    {
        return new AddressResponse
        {
            Id = address.Id,
            Label = address.Label,
            RecipientName = address.RecipientName,
            PhoneNumber = address.PhoneNumber,
            Line1 = address.Line1,
            Line2 = address.Line2,
            City = address.City,
            State = address.State,
            PostalCode = address.PostalCode,
            Country = address.Country,
            IsDefault = address.IsDefault,
            FormattedAddress = FormatAddress(address)
        };
    }

    public static string FormatAddress(UserAddress address)
    {
        return string.Join(", ", new[]
        {
            address.RecipientName,
            address.Line1,
            address.Line2,
            address.City,
            address.State,
            address.PostalCode,
            address.Country,
            address.PhoneNumber
        }.Where(part => !string.IsNullOrWhiteSpace(part)));
    }
}
