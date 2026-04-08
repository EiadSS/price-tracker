using Microsoft.EntityFrameworkCore;
using PriceTracker.Domain.Entities;

namespace PriceTracker.Infrastructure.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext dbContext)
    {
        var now = DateTimeOffset.UtcNow;

        if (!await dbContext.Products.AnyAsync())
        {
            var products = new List<Product>
            {
                new()
                {
                    Name = "ASUS ROG Strix G16",
                    Brand = "ASUS",
                    Category = "Laptop",
                    CanonicalUrl = "https://demo.local/products/asus-rog-strix-g16",
                    ImageUrl = "https://demo.local/images/asus-rog-strix-g16.jpg",
                    Sources = new List<ProductSource>
                    {
                        new()
                        {
                            StoreName = "BestBuy",
                            ProductUrl = "https://demo.local/bestbuy/asus-rog-strix-g16",
                            CurrentPrice = 1499.99m,
                            Currency = "CAD",
                            InStock = true,
                            LastCheckedAt = now
                        },
                        new()
                        {
                            StoreName = "Amazon",
                            ProductUrl = "https://demo.local/amazon/asus-rog-strix-g16",
                            CurrentPrice = 1529.99m,
                            Currency = "CAD",
                            InStock = true,
                            LastCheckedAt = now
                        }
                    }
                },
                new()
                {
                    Name = "PlayStation 5 Slim",
                    Brand = "Sony",
                    Category = "Console",
                    CanonicalUrl = "https://demo.local/products/ps5-slim",
                    ImageUrl = "https://demo.local/images/ps5-slim.jpg",
                    Sources = new List<ProductSource>
                    {
                        new()
                        {
                            StoreName = "Walmart",
                            ProductUrl = "https://demo.local/walmart/ps5-slim",
                            CurrentPrice = 649.99m,
                            Currency = "CAD",
                            InStock = false,
                            LastCheckedAt = now
                        }
                    }
                },
                new()
                {
                    Name = "NVIDIA GeForce RTX 4070 Super",
                    Brand = "NVIDIA",
                    Category = "GPU",
                    CanonicalUrl = "https://demo.local/products/rtx-4070-super",
                    ImageUrl = "https://demo.local/images/rtx-4070-super.jpg",
                    Sources = new List<ProductSource>
                    {
                        new()
                        {
                            StoreName = "Newegg",
                            ProductUrl = "https://demo.local/newegg/rtx-4070-super",
                            CurrentPrice = 829.99m,
                            Currency = "CAD",
                            InStock = true,
                            LastCheckedAt = now
                        }
                    }
                }
            };

            await dbContext.Products.AddRangeAsync(products);
            await dbContext.SaveChangesAsync();
        }

        var hasPriceSnapshots = await dbContext.PriceSnapshots.AnyAsync();
        var hasStockSnapshots = await dbContext.StockSnapshots.AnyAsync();

        if (!hasPriceSnapshots && !hasStockSnapshots)
        {
            var sources = await dbContext.ProductSources.ToListAsync();

            foreach (var source in sources)
            {
                var checkedAt = source.LastCheckedAt ?? now;

                dbContext.PriceSnapshots.Add(new PriceSnapshot
                {
                    ProductSourceId = source.Id,
                    Price = source.CurrentPrice,
                    Currency = source.Currency,
                    CheckedAt = checkedAt
                });

                dbContext.StockSnapshots.Add(new StockSnapshot
                {
                    ProductSourceId = source.Id,
                    InStock = source.InStock,
                    CheckedAt = checkedAt
                });
            }

            await dbContext.SaveChangesAsync();
        }
    }
}