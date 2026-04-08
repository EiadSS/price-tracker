using Microsoft.EntityFrameworkCore;
using PriceTracker.Infrastructure.Data;
using PriceTracker.Infrastructure.Monitoring;
using PriceTracker.Worker;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IMonitoringService, MonitoringService>();
builder.Services.AddHostedService<MonitoringWorker>();

var host = builder.Build();
host.Run();