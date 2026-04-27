using PriceTracker.Domain.Enums;

namespace PriceTracker.Domain.Entities;

public class Alert
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int WatchlistItemId { get; set; }
    public AlertType AlertType { get; set; }
    public string Message { get; set; } = string.Empty;
    public DateTimeOffset TriggeredAt { get; set; }
    public bool IsRead { get; set; }
    public bool IsSent { get; set; }

    public User User { get; set; } = null!;
    public WatchlistItem WatchlistItem { get; set; } = null!;
    public ICollection<Notification> Notifications { get; set; } = new List<Notification>();
}