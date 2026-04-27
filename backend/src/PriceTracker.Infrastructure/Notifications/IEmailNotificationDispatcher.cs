namespace PriceTracker.Infrastructure.Notifications;

public interface IEmailNotificationDispatcher
{
    Task<int> ProcessQueuedEmailsAsync(CancellationToken cancellationToken);
}