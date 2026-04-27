namespace PriceTracker.Api.Contracts.Requests.Notifications;

public class UpdateNotificationPreferencesRequest
{
    public bool EmailEnabled { get; set; }
    public bool InAppEnabled { get; set; }
    public bool PriceDropAlertsEnabled { get; set; }
    public bool RestockAlertsEnabled { get; set; }
}