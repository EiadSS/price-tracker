using Microsoft.EntityFrameworkCore;
using PriceTracker.Infrastructure.Data;
using PriceTracker.Infrastructure.Monitoring;
using PriceTracker.Infrastructure.Notifications;
using PriceTracker.Worker;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IMonitoringService, MonitoringService>();
builder.Services.AddScoped<IEmailNotificationDispatcher, EmailNotificationDispatcher>();

builder.Services.AddHostedService<MonitoringWorker>();
builder.Services.AddHostedService<EmailNotificationWorker>();

var host = builder.Build();
host.Run();