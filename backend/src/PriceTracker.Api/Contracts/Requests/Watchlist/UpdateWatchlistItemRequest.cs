namespace PriceTracker.Api.Contracts.Requests.Watchlist;

public class UpdateWatchlistItemRequest
{
    public decimal? TargetPrice { get; set; }
    public bool RestockAlertEnabled { get; set; }
    public bool IsActive { get; set; }
}