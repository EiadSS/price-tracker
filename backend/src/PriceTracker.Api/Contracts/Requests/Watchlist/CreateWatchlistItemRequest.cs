namespace PriceTracker.Api.Contracts.Requests.Watchlist;

public class CreateWatchlistItemRequest
{
    public int ProductId { get; set; }
    public decimal? TargetPrice { get; set; }
    public bool RestockAlertEnabled { get; set; }
}