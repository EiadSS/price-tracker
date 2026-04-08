namespace PriceTracker.Domain.Entities;

public class WatchlistItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int ProductId { get; set; }
    public decimal? TargetPrice { get; set; }
    public bool RestockAlertEnabled { get; set; }
    public bool IsActive { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    public User User { get; set; } = null!;
    public Product Product { get; set; } = null!;
    public ICollection<Alert> Alerts { get; set; } = new List<Alert>();
}