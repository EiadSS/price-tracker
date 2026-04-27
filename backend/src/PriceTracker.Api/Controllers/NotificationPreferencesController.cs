using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PriceTracker.Api.Contracts.Requests.Notifications;
using PriceTracker.Domain.Entities;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/notifications/preferences")]
public class NotificationPreferencesController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public NotificationPreferencesController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetPreferences()
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var preference = await _dbContext.NotificationPreferences
            .FirstOrDefaultAsync(x => x.UserId == userId.Value);

        if (preference is null)
        {
            preference = new NotificationPreference
            {
                UserId = userId.Value,
                EmailEnabled = true,
                InAppEnabled = true,
                PriceDropAlertsEnabled = true,
                RestockAlertsEnabled = true
            };

            _dbContext.NotificationPreferences.Add(preference);
            await _dbContext.SaveChangesAsync();
        }

        return Ok(new
        {
            preference.EmailEnabled,
            preference.InAppEnabled,
            preference.PriceDropAlertsEnabled,
            preference.RestockAlertsEnabled
        });
    }

    [HttpPut]
    public async Task<IActionResult> UpdatePreferences(UpdateNotificationPreferencesRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var preference = await _dbContext.NotificationPreferences
            .FirstOrDefaultAsync(x => x.UserId == userId.Value);

        if (preference is null)
        {
            preference = new NotificationPreference
            {
                UserId = userId.Value
            };

            _dbContext.NotificationPreferences.Add(preference);
        }

        preference.EmailEnabled = request.EmailEnabled;
        preference.InAppEnabled = request.InAppEnabled;
        preference.PriceDropAlertsEnabled = request.PriceDropAlertsEnabled;
        preference.RestockAlertsEnabled = request.RestockAlertsEnabled;

        await _dbContext.SaveChangesAsync();

        return Ok(new
        {
            preference.EmailEnabled,
            preference.InAppEnabled,
            preference.PriceDropAlertsEnabled,
            preference.RestockAlertsEnabled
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