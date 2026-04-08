namespace PriceTracker.Infrastructure.Monitoring;

public interface IMonitoringService
{
    Task<MonitoringRunResult> RunChecksAsync(CancellationToken cancellationToken);
}