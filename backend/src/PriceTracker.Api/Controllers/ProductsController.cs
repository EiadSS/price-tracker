using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public ProductsController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetProducts()
    {
        var products = await _dbContext.Products
            .Include(p => p.Sources)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.Brand,
                p.Category,
                p.ImageUrl,
                Sources = p.Sources.Select(s => new
                {
                    s.Id,
                    s.StoreName,
                    s.CurrentPrice,
                    s.Currency,
                    s.InStock,
                    s.LastCheckedAt
                })
            })
            .ToListAsync();

        return Ok(products);
    }
}