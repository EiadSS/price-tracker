using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/notifications")]
public class NotificationHistoryController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public NotificationHistoryController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetNotifications()
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var notifications = await _dbContext.Notifications
            .Include(n => n.Alert)
            .Where(n => n.Alert.UserId == userId.Value)
            .OrderByDescending(n => n.Alert.TriggeredAt)
            .Select(n => new
            {
                n.Id,
                n.Channel,
                n.Status,
                n.SentAt,
                n.AlertId,
                Message = n.Alert.Message,
                AlertType = n.Alert.AlertType.ToString(),
                TriggeredAt = n.Alert.TriggeredAt,
                IsRead = n.Alert.IsRead
            })
            .ToListAsync();

        return Ok(notifications);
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