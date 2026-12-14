using Microsoft.AspNetCore.Mvc;
using PlotLayout3D.Repositories;

namespace PlotLayout3D.Controllers;

[ApiController]
[Route("api")]
public class LayoutApiController : ControllerBase
{
    private readonly ILayoutRepository _repo;
    public LayoutApiController(ILayoutRepository repo) => _repo = repo;

    // GET /api/layout  -> geometry for the 3D scene
    [HttpGet("layout")]
    public IActionResult GetLayout() => Ok(_repo.GetLayout());

    // GET /api/plots/12 -> details shown when a plot is clicked
    [HttpGet("plots/{plotNo:int}")]
    public IActionResult GetPlot(int plotNo)
    {
        var plot = _repo.GetPlot(plotNo);
        return plot is null ? NotFound(new { message = $"Plot {plotNo} not found" }) : Ok(plot);
    }
}
