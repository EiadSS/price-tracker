using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PriceTracker.Api.Contracts.Requests.Watchlist;
using PriceTracker.Domain.Entities;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/watchlist")]
public class WatchlistController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public WatchlistController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetWatchlist()
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var items = await _dbContext.WatchlistItems
            .AsNoTracking()
            .Where(w => w.UserId == userId.Value)
            .Include(w => w.Product)
                .ThenInclude(p => p.Sources)
            .Select(w => new
            {
                w.Id,
                w.ProductId,
                w.TargetPrice,
                w.RestockAlertEnabled,
                w.IsActive,
                w.CreatedAt,
                Product = new
                {
                    w.Product.Id,
                    w.Product.Name,
                    w.Product.Brand,
                    w.Product.Category,
                    w.Product.ImageUrl,
                    Sources = w.Product.Sources.Select(s => new
                    {
                        s.Id,
                        s.StoreName,
                        s.CurrentPrice,
                        s.Currency,
                        s.InStock,
                        s.LastCheckedAt
                    })
                }
            })
            .ToListAsync();

        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> CreateWatchlistItem(CreateWatchlistItemRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var productExists = await _dbContext.Products.AnyAsync(p => p.Id == request.ProductId);
        if (!productExists)
        {
            return NotFound(new { message = "Product not found." });
        }

        var alreadyExists = await _dbContext.WatchlistItems
            .AnyAsync(w => w.UserId == userId.Value && w.ProductId == request.ProductId);

        if (alreadyExists)
        {
            return BadRequest(new { message = "This product is already in your watchlist." });
        }

        var item = new WatchlistItem
        {
            UserId = userId.Value,
            ProductId = request.ProductId,
            TargetPrice = request.TargetPrice,
            RestockAlertEnabled = request.RestockAlertEnabled,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        _dbContext.WatchlistItems.Add(item);
        await _dbContext.SaveChangesAsync();

        return Ok(new
        {
            item.Id,
            item.ProductId,
            item.TargetPrice,
            item.RestockAlertEnabled,
            item.IsActive,
            item.CreatedAt
        });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateWatchlistItem(int id, UpdateWatchlistItemRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var item = await _dbContext.WatchlistItems
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == userId.Value);

        if (item is null)
        {
            return NotFound(new { message = "Watchlist item not found." });
        }

        item.TargetPrice = request.TargetPrice;
        item.RestockAlertEnabled = request.RestockAlertEnabled;
        item.IsActive = request.IsActive;

        await _dbContext.SaveChangesAsync();

        return Ok(new
        {
            item.Id,
            item.ProductId,
            item.TargetPrice,
            item.RestockAlertEnabled,
            item.IsActive,
            item.CreatedAt
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteWatchlistItem(int id)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var item = await _dbContext.WatchlistItems
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == userId.Value);

        if (item is null)
        {
            return NotFound(new { message = "Watchlist item not found." });
        }

        _dbContext.WatchlistItems.Remove(item);
        await _dbContext.SaveChangesAsync();

        return NoContent();
    }

    private int? GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (int.TryParse(userIdClaim, out var userId))
        {
            return userId;
        }

        return null;
    }
}