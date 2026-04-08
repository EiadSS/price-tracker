using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/alerts")]
public class AlertsController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public AlertsController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetAlerts()
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var alerts = await _dbContext.Alerts
            .AsNoTracking()
            .Where(a => a.UserId == userId.Value)
            .OrderByDescending(a => a.TriggeredAt)
            .Select(a => new
            {
                a.Id,
                a.AlertType,
                a.Message,
                a.TriggeredAt,
                a.IsRead,
                a.IsSent
            })
            .ToListAsync();

        return Ok(alerts);
    }

    [HttpPut("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var alert = await _dbContext.Alerts
            .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);

        if (alert is null)
        {
            return NotFound(new { message = "Alert not found." });
        }

        alert.IsRead = true;
        await _dbContext.SaveChangesAsync();

        return Ok(new
        {
            alert.Id,
            alert.AlertType,
            alert.Message,
            alert.TriggeredAt,
            alert.IsRead,
            alert.IsSent
        });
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