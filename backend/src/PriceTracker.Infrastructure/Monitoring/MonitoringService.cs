using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using PriceTracker.Domain.Entities;
using PriceTracker.Domain.Enums;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Infrastructure.Monitoring;

public class MonitoringService : IMonitoringService
{
    private readonly AppDbContext _dbContext;
    private readonly ILogger<MonitoringService> _logger;

    public MonitoringService(AppDbContext dbContext, ILogger<MonitoringService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<MonitoringRunResult> RunChecksAsync(CancellationToken cancellationToken)
    {
        var result = new MonitoringRunResult();
        var now = DateTimeOffset.UtcNow;

        var watchlistItems = await _dbContext.WatchlistItems
            .Where(w => w.IsActive)
            .Include(w => w.Product)
                .ThenInclude(p => p.Sources)
            .ToListAsync(cancellationToken);

        if (watchlistItems.Count == 0)
        {
            return result;
        }

        var distinctSources = watchlistItems
            .SelectMany(w => w.Product.Sources)
            .GroupBy(s => s.Id)
            .Select(g => g.First())
            .ToList();

        var sourceStates = new Dictionary<int, SourceState>();

        foreach (var source in distinctSources)
        {
            var previousPrice = await _dbContext.PriceSnapshots
                .AsNoTracking()
                .Where(x => x.ProductSourceId == source.Id)
                .OrderByDescending(x => x.CheckedAt)
                .Select(x => (decimal?)x.Price)
                .FirstOrDefaultAsync(cancellationToken);

            var previousInStock = await _dbContext.StockSnapshots
                .AsNoTracking()
                .Where(x => x.ProductSourceId == source.Id)
                .OrderByDescending(x => x.CheckedAt)
                .Select(x => (bool?)x.InStock)
                .FirstOrDefaultAsync(cancellationToken);

            sourceStates[source.Id] = new SourceState
            {
                SourceId = source.Id,
                StoreName = source.StoreName,
                ProductId = source.ProductId,
                PreviousPrice = previousPrice,
                PreviousInStock = previousInStock,
                CurrentPrice = source.CurrentPrice,
                CurrentInStock = source.InStock,
                Currency = source.Currency
            };

            _dbContext.PriceSnapshots.Add(new PriceSnapshot
            {
                ProductSourceId = source.Id,
                Price = source.CurrentPrice,
                Currency = source.Currency,
                CheckedAt = now
            });

            _dbContext.StockSnapshots.Add(new StockSnapshot
            {
                ProductSourceId = source.Id,
                InStock = source.InStock,
                CheckedAt = now
            });

            source.LastCheckedAt = now;
            result.SourcesChecked++;
        }

        foreach (var watchlistItem in watchlistItems)
        {
            foreach (var source in watchlistItem.Product.Sources)
            {
                var state = sourceStates[source.Id];

                if (watchlistItem.TargetPrice.HasValue &&
                    state.PreviousPrice.HasValue &&
                    state.PreviousPrice.Value > watchlistItem.TargetPrice.Value &&
                    state.CurrentPrice <= watchlistItem.TargetPrice.Value)
                {
                    _dbContext.Alerts.Add(new Alert
                    {
                        UserId = watchlistItem.UserId,
                        WatchlistItemId = watchlistItem.Id,
                        AlertType = AlertType.PriceTargetReached,
                        Message = $"{watchlistItem.Product.Name} dropped to {state.CurrentPrice:F2} {state.Currency} at {state.StoreName}, which is at or below your target price of {watchlistItem.TargetPrice.Value:F2}.",
                        TriggeredAt = now,
                        IsRead = false,
                        IsSent = false
                    });

                    result.AlertsCreated++;
                }

                if (watchlistItem.RestockAlertEnabled &&
                    state.PreviousInStock.HasValue &&
                    !state.PreviousInStock.Value &&
                    state.CurrentInStock)
                {
                    _dbContext.Alerts.Add(new Alert
                    {
                        UserId = watchlistItem.UserId,
                        WatchlistItemId = watchlistItem.Id,
                        AlertType = AlertType.Restocked,
                        Message = $"{watchlistItem.Product.Name} is back in stock at {state.StoreName}.",
                        TriggeredAt = now,
                        IsRead = false,
                        IsSent = false
                    });

                    result.AlertsCreated++;
                }
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Monitoring run completed. Sources checked: {SourcesChecked}, alerts created: {AlertsCreated}",
            result.SourcesChecked,
            result.AlertsCreated);

        return result;
    }

    private sealed class SourceState
    {
        public int SourceId { get; set; }
        public int ProductId { get; set; }
        public string StoreName { get; set; } = string.Empty;
        public decimal? PreviousPrice { get; set; }
        public bool? PreviousInStock { get; set; }
        public decimal CurrentPrice { get; set; }
        public bool CurrentInStock { get; set; }
        public string Currency { get; set; } = "CAD";
    }
}