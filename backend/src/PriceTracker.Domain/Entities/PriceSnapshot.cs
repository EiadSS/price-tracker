namespace PriceTracker.Domain.Entities;

public class PriceSnapshot
{
    public int Id { get; set; }
    public int ProductSourceId { get; set; }
    public decimal Price { get; set; }
    public string Currency { get; set; } = "USD";
    public DateTimeOffset CheckedAt { get; set; }

    public ProductSource ProductSource { get; set; } = null!;
}