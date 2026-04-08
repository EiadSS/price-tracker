using PriceTracker.Infrastructure.Monitoring;

namespace PriceTracker.Worker;

public class MonitoringWorker : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<MonitoringWorker> _logger;

    public MonitoringWorker(IServiceProvider serviceProvider, ILogger<MonitoringWorker> logger)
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
                var monitoringService = scope.ServiceProvider.GetRequiredService<IMonitoringService>();

                var result = await monitoringService.RunChecksAsync(stoppingToken);

                _logger.LogInformation(
                    "Worker run complete. Sources checked: {SourcesChecked}, alerts created: {AlertsCreated}",
                    result.SourcesChecked,
                    result.AlertsCreated);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Worker monitoring run failed.");
            }

            await Task.Delay(TimeSpan.FromMinutes(2), stoppingToken);
        }
    }
}