namespace PriceTracker.Domain.Entities;

public class NotificationPreference
{
    public int Id { get; set; }
    public int UserId { get; set; }

    public bool EmailEnabled { get; set; }
    public bool InAppEnabled { get; set; }
    public bool PriceDropAlertsEnabled { get; set; }
    public bool RestockAlertsEnabled { get; set; }

    public User User { get; set; } = null!;
}