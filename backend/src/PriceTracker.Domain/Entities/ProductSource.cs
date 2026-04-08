namespace PriceTracker.Domain.Entities;

public class ProductSource
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string StoreName { get; set; } = string.Empty;
    public string ProductUrl { get; set; } = string.Empty;
    public decimal CurrentPrice { get; set; }
    public string Currency { get; set; } = "USD";
    public bool InStock { get; set; }
    public DateTimeOffset? LastCheckedAt { get; set; }

    public Product Product { get; set; } = null!;
    public ICollection<PriceSnapshot> PriceSnapshots { get; set; } = new List<PriceSnapshot>();
    public ICollection<StockSnapshot> StockSnapshots { get; set; } = new List<StockSnapshot>();
}