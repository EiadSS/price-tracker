namespace PriceTracker.Domain.Entities;
public class Notification
{
    public int Id { get; set; }
    public int AlertId { get; set; }
    public string Channel { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTimeOffset? SentAt { get; set; }

    public Alert Alert { get; set; } = null!;
}