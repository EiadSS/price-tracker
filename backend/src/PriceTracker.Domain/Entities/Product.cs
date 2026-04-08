namespace PriceTracker.Domain.Entities;

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string CanonicalUrl { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;

    public ICollection<ProductSource> Sources { get; set; } = new List<ProductSource>();
    public ICollection<WatchlistItem> WatchlistItems { get; set; } = new List<WatchlistItem>();
}