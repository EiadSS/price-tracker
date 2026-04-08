namespace PriceTracker.Api.Contracts.Requests.Admin;

public class SimulateProductSourceRequest
{
    public decimal? CurrentPrice { get; set; }
    public bool? InStock { get; set; }
}