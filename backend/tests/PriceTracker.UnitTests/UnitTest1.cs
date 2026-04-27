using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using PriceTracker.Domain.Entities;
using PriceTracker.Domain.Enums;
using PriceTracker.Infrastructure.Data;
using PriceTracker.Infrastructure.Monitoring;
using PriceTracker.Infrastructure.Notifications;

namespace PriceTracker.UnitTests;

public class MonitoringServiceTests
{
    [Fact]
    public async Task RunChecksAsync_WhenPriceCrossesBelowTarget_CreatesPriceDropAlertAndNotifications()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var dbContext = new AppDbContext(options);

        var user = new User
        {
            Id = 1,
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            CreatedAt = DateTimeOffset.UtcNow
        };

        var product = new Product
        {
            Id = 1,
            Name = "ASUS ROG Strix G16",
            Brand = "ASUS",
            Category = "Laptop"
        };

        var source = new ProductSource
        {
            Id = 1,
            ProductId = product.Id,
            StoreName = "BestBuy",
            ProductUrl = "https://demo.local/asus",
            CurrentPrice = 799.00m,
            Currency = "CAD",
            InStock = true
        };

        var watchlistItem = new WatchlistItem
        {
            Id = 1,
            UserId = user.Id,
            ProductId = product.Id,
            TargetPrice = 800.00m,
            RestockAlertEnabled = false,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var preference = new NotificationPreference
        {
            Id = 1,
            UserId = user.Id,
            EmailEnabled = true,
            InAppEnabled = true,
            PriceDropAlertsEnabled = true,
            RestockAlertsEnabled = true
        };

        var previousPriceSnapshot = new PriceSnapshot
        {
            ProductSourceId = source.Id,
            Price = 850.00m,
            Currency = "CAD",
            CheckedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };

        var previousStockSnapshot = new StockSnapshot
        {
            ProductSourceId = source.Id,
            InStock = true,
            CheckedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };

        dbContext.Users.Add(user);
        dbContext.Products.Add(product);
        dbContext.ProductSources.Add(source);
        dbContext.WatchlistItems.Add(watchlistItem);
        dbContext.NotificationPreferences.Add(preference);
        dbContext.PriceSnapshots.Add(previousPriceSnapshot);
        dbContext.StockSnapshots.Add(previousStockSnapshot);

        await dbContext.SaveChangesAsync();

        var service = new MonitoringService(
            dbContext,
            NullLogger<MonitoringService>.Instance);

        var result = await service.RunChecksAsync(CancellationToken.None);

        result.AlertsCreated.Should().Be(1);

        var alert = await dbContext.Alerts
            .Include(a => a.Notifications)
            .SingleAsync();

        alert.AlertType.Should().Be(AlertType.PriceTargetReached);
        alert.UserId.Should().Be(user.Id);
        alert.WatchlistItemId.Should().Be(watchlistItem.Id);
        alert.Message.Should().Contain("dropped to 799.00 CAD");
        alert.Notifications.Should().HaveCount(2);

        alert.Notifications.Should().Contain(n =>
            n.Channel == "InApp" &&
            n.Status == "Sent" &&
            n.SentAt != null);

        alert.Notifications.Should().Contain(n =>
            n.Channel == "Email" &&
            n.Status == "Queued" &&
            n.SentAt == null);
    }

    [Fact]
    public async Task RunChecksAsync_WhenProductRestocks_CreatesRestockAlertAndNotifications()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var dbContext = new AppDbContext(options);

        var user = new User
        {
            Id = 1,
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            CreatedAt = DateTimeOffset.UtcNow
        };

        var product = new Product
        {
            Id = 1,
            Name = "PlayStation 5 Slim",
            Brand = "Sony",
            Category = "Console"
        };

        var source = new ProductSource
        {
            Id = 1,
            ProductId = product.Id,
            StoreName = "Walmart",
            ProductUrl = "https://demo.local/ps5",
            CurrentPrice = 649.99m,
            Currency = "CAD",
            InStock = true
        };

        var watchlistItem = new WatchlistItem
        {
            Id = 1,
            UserId = user.Id,
            ProductId = product.Id,
            TargetPrice = null,
            RestockAlertEnabled = true,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var preference = new NotificationPreference
        {
            Id = 1,
            UserId = user.Id,
            EmailEnabled = true,
            InAppEnabled = true,
            PriceDropAlertsEnabled = true,
            RestockAlertsEnabled = true
        };

        var previousPriceSnapshot = new PriceSnapshot
        {
            ProductSourceId = source.Id,
            Price = 649.99m,
            Currency = "CAD",
            CheckedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };

        var previousStockSnapshot = new StockSnapshot
        {
            ProductSourceId = source.Id,
            InStock = false,
            CheckedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };

        dbContext.Users.Add(user);
        dbContext.Products.Add(product);
        dbContext.ProductSources.Add(source);
        dbContext.WatchlistItems.Add(watchlistItem);
        dbContext.NotificationPreferences.Add(preference);
        dbContext.PriceSnapshots.Add(previousPriceSnapshot);
        dbContext.StockSnapshots.Add(previousStockSnapshot);

        await dbContext.SaveChangesAsync();

        var service = new MonitoringService(
            dbContext,
            NullLogger<MonitoringService>.Instance);

        var result = await service.RunChecksAsync(CancellationToken.None);

        result.AlertsCreated.Should().Be(1);

        var alert = await dbContext.Alerts
            .Include(a => a.Notifications)
            .SingleAsync();

        alert.AlertType.Should().Be(AlertType.Restocked);
        alert.UserId.Should().Be(user.Id);
        alert.WatchlistItemId.Should().Be(watchlistItem.Id);
        alert.Message.Should().Contain("back in stock");
        alert.Notifications.Should().HaveCount(2);

        alert.Notifications.Should().Contain(n =>
            n.Channel == "InApp" &&
            n.Status == "Sent" &&
            n.SentAt != null);

        alert.Notifications.Should().Contain(n =>
            n.Channel == "Email" &&
            n.Status == "Queued" &&
            n.SentAt == null);
    }

    [Fact]
    public async Task ProcessQueuedEmailsAsync_WhenEmailNotificationIsQueued_MarksEmailAsSent()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var dbContext = new AppDbContext(options);

        var user = new User
        {
            Id = 1,
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            CreatedAt = DateTimeOffset.UtcNow
        };

        var product = new Product
        {
            Id = 1,
            Name = "ASUS ROG Strix G16",
            Brand = "ASUS",
            Category = "Laptop"
        };

        var watchlistItem = new WatchlistItem
        {
            Id = 1,
            UserId = user.Id,
            ProductId = product.Id,
            TargetPrice = 800.00m,
            RestockAlertEnabled = true,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var alert = new Alert
        {
            Id = 1,
            UserId = user.Id,
            WatchlistItemId = watchlistItem.Id,
            AlertType = AlertType.PriceTargetReached,
            Message = "ASUS ROG Strix G16 dropped to 799.00 CAD at BestBuy.",
            TriggeredAt = DateTimeOffset.UtcNow,
            IsRead = false,
            IsSent = false
        };

        var notification = new Notification
        {
            Id = 1,
            AlertId = alert.Id,
            Channel = "Email",
            Status = "Queued",
            SentAt = null
        };

        dbContext.Users.Add(user);
        dbContext.Products.Add(product);
        dbContext.WatchlistItems.Add(watchlistItem);
        dbContext.Alerts.Add(alert);
        dbContext.Notifications.Add(notification);

        await dbContext.SaveChangesAsync();

        var dispatcher = new EmailNotificationDispatcher(
            dbContext,
            NullLogger<EmailNotificationDispatcher>.Instance);

        var processedCount = await dispatcher.ProcessQueuedEmailsAsync(CancellationToken.None);

        processedCount.Should().Be(1);

        var updatedNotification = await dbContext.Notifications.SingleAsync();

        updatedNotification.Status.Should().Be("Sent");
        updatedNotification.SentAt.Should().NotBeNull();
    }

    [Fact]
    public async Task RunChecksAsync_WhenPriceDropAlertsDisabled_DoesNotCreatePriceDropAlert()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var dbContext = new AppDbContext(options);

        var user = new User
        {
            Id = 1,
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            CreatedAt = DateTimeOffset.UtcNow
        };

        var product = new Product
        {
            Id = 1,
            Name = "ASUS ROG Strix G16",
            Brand = "ASUS",
            Category = "Laptop"
        };

        var source = new ProductSource
        {
            Id = 1,
            ProductId = product.Id,
            StoreName = "BestBuy",
            ProductUrl = "https://demo.local/asus",
            CurrentPrice = 799.00m,
            Currency = "CAD",
            InStock = true
        };

        var watchlistItem = new WatchlistItem
        {
            Id = 1,
            UserId = user.Id,
            ProductId = product.Id,
            TargetPrice = 800.00m,
            RestockAlertEnabled = false,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var preference = new NotificationPreference
        {
            Id = 1,
            UserId = user.Id,
            EmailEnabled = true,
            InAppEnabled = true,
            PriceDropAlertsEnabled = false,
            RestockAlertsEnabled = true
        };

        var previousPriceSnapshot = new PriceSnapshot
        {
            ProductSourceId = source.Id,
            Price = 850.00m,
            Currency = "CAD",
            CheckedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };

        var previousStockSnapshot = new StockSnapshot
        {
            ProductSourceId = source.Id,
            InStock = true,
            CheckedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };

        dbContext.Users.Add(user);
        dbContext.Products.Add(product);
        dbContext.ProductSources.Add(source);
        dbContext.WatchlistItems.Add(watchlistItem);
        dbContext.NotificationPreferences.Add(preference);
        dbContext.PriceSnapshots.Add(previousPriceSnapshot);
        dbContext.StockSnapshots.Add(previousStockSnapshot);

        await dbContext.SaveChangesAsync();

        var service = new MonitoringService(
            dbContext,
            NullLogger<MonitoringService>.Instance);

        var result = await service.RunChecksAsync(CancellationToken.None);

        result.AlertsCreated.Should().Be(0);

        var alertsCount = await dbContext.Alerts.CountAsync();
        var notificationsCount = await dbContext.Notifications.CountAsync();

        alertsCount.Should().Be(0);
        notificationsCount.Should().Be(0);
    }

}