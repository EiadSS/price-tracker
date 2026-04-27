using Microsoft.EntityFrameworkCore;
using PriceTracker.Domain.Entities;

namespace PriceTracker.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductSource> ProductSources => Set<ProductSource>();
    public DbSet<WatchlistItem> WatchlistItems => Set<WatchlistItem>();
    public DbSet<PriceSnapshot> PriceSnapshots => Set<PriceSnapshot>();
    public DbSet<StockSnapshot> StockSnapshots => Set<StockSnapshot>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<Alert> Alerts => Set<Alert>();
    public DbSet<NotificationPreference> NotificationPreferences => Set<NotificationPreference>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Email).IsRequired().HasMaxLength(256);
            entity.Property(x => x.PasswordHash).IsRequired();
            entity.HasIndex(x => x.Email).IsUnique();
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).IsRequired().HasMaxLength(200);
            entity.Property(x => x.Brand).HasMaxLength(100);
            entity.Property(x => x.Category).HasMaxLength(100);
            entity.Property(x => x.CanonicalUrl).HasMaxLength(1000);
            entity.Property(x => x.ImageUrl).HasMaxLength(1000);
        });

        modelBuilder.Entity<ProductSource>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.StoreName).IsRequired().HasMaxLength(100);
            entity.Property(x => x.ProductUrl).IsRequired().HasMaxLength(1000);
            entity.Property(x => x.Currency).IsRequired().HasMaxLength(10);
            entity.Property(x => x.CurrentPrice).HasColumnType("numeric(18,2)");

            entity.HasOne(x => x.Product)
                .WithMany(x => x.Sources)
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<WatchlistItem>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.TargetPrice).HasColumnType("numeric(18,2)");

            entity.HasOne(x => x.User)
                .WithMany(x => x.WatchlistItems)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Product)
                .WithMany(x => x.WatchlistItems)
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => new { x.UserId, x.ProductId }).IsUnique();
        });

        modelBuilder.Entity<PriceSnapshot>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Price).HasColumnType("numeric(18,2)");
            entity.Property(x => x.Currency).IsRequired().HasMaxLength(10);

            entity.HasOne(x => x.ProductSource)
                .WithMany(x => x.PriceSnapshots)
                .HasForeignKey(x => x.ProductSourceId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<StockSnapshot>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.HasOne(x => x.ProductSource)
                .WithMany(x => x.StockSnapshots)
                .HasForeignKey(x => x.ProductSourceId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Alert>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Message).IsRequired().HasMaxLength(500);

            entity.HasOne(x => x.User)
                .WithMany(x => x.Alerts)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.WatchlistItem)
                .WithMany(x => x.Alerts)
                .HasForeignKey(x => x.WatchlistItemId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<NotificationPreference>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.HasOne(x => x.User)
                .WithOne(x => x.NotificationPreference)
                .HasForeignKey<NotificationPreference>(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => x.UserId).IsUnique();
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Channel).IsRequired().HasMaxLength(50);
            entity.Property(x => x.Status).IsRequired().HasMaxLength(50);

            entity.HasOne(x => x.Alert)
                .WithMany(x => x.Notifications)
                .HasForeignKey(x => x.AlertId)
                .OnDelete(DeleteBehavior.Cascade);
        });
        
    }
}