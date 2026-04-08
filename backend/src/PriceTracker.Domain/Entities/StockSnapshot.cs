namespace PriceTracker.Domain.Entities;

public class StockSnapshot
{
    public int Id { get; set; }
    public int ProductSourceId { get; set; }
    public bool InStock { get; set; }
    public DateTimeOffset CheckedAt { get; set; }

    public ProductSource ProductSource { get; set; } = null!;
}