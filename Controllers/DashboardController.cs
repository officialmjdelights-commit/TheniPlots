using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PlotLayout3D.Repositories;

namespace PlotLayout3D.Controllers
{
    //[Authorize]
    public class DashboardController : Controller
    {
        private readonly ILayoutRepository _repo;
        public DashboardController(ILayoutRepository repo) => _repo = repo;

        public IActionResult Index() => View(_repo.GetLayout());
    }
}
