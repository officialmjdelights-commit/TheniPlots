using Microsoft.AspNetCore.Mvc;
using PlotLayout3D.Repositories;

namespace PlotLayout3D.Controllers;

public class HomeController : Controller
{
    public IActionResult Index()
    {
        return View();
    }

}
