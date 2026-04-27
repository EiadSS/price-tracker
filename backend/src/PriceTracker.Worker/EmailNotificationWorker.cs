using PriceTracker.Infrastructure.Notifications;

namespace PriceTracker.Worker;

public class EmailNotificationWorker : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<EmailNotificationWorker> _logger;

    public EmailNotificationWorker(
        IServiceProvider serviceProvider,
        ILogger<EmailNotificationWorker> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var dispatcher = scope.ServiceProvider.GetRequiredService<IEmailNotificationDispatcher>();

                var sentCount = await dispatcher.ProcessQueuedEmailsAsync(stoppingToken);

                _logger.LogInformation(
                    "Email notification worker run complete. Emails processed: {SentCount}",
                    sentCount);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Email notification worker run failed.");
            }

            await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
        }
    }
}