using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PriceTracker.Api.Contracts.Requests.Admin;
using PriceTracker.Infrastructure.Data;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Route("api/admin/sources")]
public class AdminSourcesController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public AdminSourcesController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpPost("{id:int}/simulate")]
    public async Task<IActionResult> SimulateSource(int id, SimulateProductSourceRequest request)
    {
        var source = await _dbContext.ProductSources
            .FirstOrDefaultAsync(x => x.Id == id);

        if (source is null)
        {
            return NotFound(new { message = "Product source not found." });
        }

        if (request.CurrentPrice is null && request.InStock is null)
        {
            return BadRequest(new { message = "Provide at least one field to simulate." });
        }

        if (request.CurrentPrice.HasValue)
        {
            source.CurrentPrice = request.CurrentPrice.Value;
        }

        if (request.InStock.HasValue)
        {
            source.InStock = request.InStock.Value;
        }

        source.LastCheckedAt = DateTimeOffset.UtcNow;

        await _dbContext.SaveChangesAsync();

        return Ok(new
        {
            source.Id,
            source.StoreName,
            source.CurrentPrice,
            source.Currency,
            source.InStock,
            source.LastCheckedAt
        });
    }
}