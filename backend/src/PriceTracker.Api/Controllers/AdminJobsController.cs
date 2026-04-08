using Microsoft.AspNetCore.Mvc;
using PriceTracker.Infrastructure.Monitoring;

namespace PriceTracker.Api.Controllers;

[ApiController]
[Route("api/admin/jobs")]
public class AdminJobsController : ControllerBase
{
    private readonly IMonitoringService _monitoringService;

    public AdminJobsController(IMonitoringService monitoringService)
    {
        _monitoringService = monitoringService;
    }

    [HttpPost("run-checks")]
    public async Task<IActionResult> RunChecks(CancellationToken cancellationToken)
    {
        var result = await _monitoringService.RunChecksAsync(cancellationToken);
        return Ok(result);
    }
}