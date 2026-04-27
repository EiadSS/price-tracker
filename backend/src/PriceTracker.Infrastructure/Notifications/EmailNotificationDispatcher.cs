using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Infrastructure.Notifications;

public class EmailNotificationDispatcher : IEmailNotificationDispatcher
{
    private readonly AppDbContext _dbContext;
    private readonly ILogger<EmailNotificationDispatcher> _logger;

    public EmailNotificationDispatcher(
        AppDbContext dbContext,
        ILogger<EmailNotificationDispatcher> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<int> ProcessQueuedEmailsAsync(CancellationToken cancellationToken)
    {
        var queuedNotifications = await _dbContext.Notifications
            .Include(n => n.Alert)
                .ThenInclude(a => a.User)
            .Where(n => n.Channel == "Email" && n.Status == "Queued")
            .OrderBy(n => n.Id)
            .Take(25)
            .ToListAsync(cancellationToken);

        if (queuedNotifications.Count == 0)
        {
            return 0;
        }

        var sentCount = 0;
        var now = DateTimeOffset.UtcNow;

        foreach (var notification in queuedNotifications)
        {
            try
            {
                var userEmail = notification.Alert.User.Email;
                var message = notification.Alert.Message;

                _logger.LogInformation(
                    "Fake email send -> To: {Email}, AlertId: {AlertId}, Message: {Message}",
                    userEmail,
                    notification.AlertId,
                    message);

                notification.Status = "Sent";
                notification.SentAt = now;

                sentCount++;
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed to process queued email notification {NotificationId}",
                    notification.Id);

                notification.Status = "Failed";
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return sentCount;
    }
}