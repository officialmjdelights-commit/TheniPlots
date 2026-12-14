using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PlotLayout3D.Services;

namespace PlotLayout3D.Controllers
{
    public class AccountController : Controller
    {
        private readonly IAccountService _accoutService;

        public AccountController(IAccountService accountService)
        {
            _accoutService = accountService;
        }

        [AllowAnonymous]
        public IActionResult Login() => User.Identity?.IsAuthenticated == true ? RedirectToAction("Index", "Home") : View();

        [HttpPost]
        public async Task<IActionResult> Login(string email, string password)
        {
            var result = await _accoutService.LoginAsync(email.Trim().ToLowerInvariant(), password);
            if (result.User is null)
            {
                ModelState.AddModelError("", "Invalid email or password.");
                return View();
            }
            Response.Cookies.Append("plotnest_auth", result.Token!, CookieOptions());
            return RedirectToAction("Index", "Home");
        }

        [AllowAnonymous]
        public IActionResult Signup()
        {
            return View();
        }

        [HttpPost, AllowAnonymous, ValidateAntiForgeryToken]
        public async Task<IActionResult> Signup(string fullName, string email, string password, string confirmPassword)
        {
            if (string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(email) || password.Length < 8 || password != confirmPassword)
            {
                ViewBag.Error = "Enter valid details. Passwords must match and contain at least 8 characters.";
                return View();
            }
            var result = await _accoutService.RegisterAsync(fullName.Trim(), email.Trim().ToLowerInvariant(), password);
            if (!result.Success)
            {
                ViewBag.Error = result.Error;
                return View();
            }
            var login = await _accoutService.LoginAsync(email.Trim().ToLowerInvariant(), password);
            Response.Cookies.Append("plotnest_auth", login.Token!, CookieOptions());
            return RedirectToAction("Index", "Home");
        }

        [HttpPost, Authorize, ValidateAntiForgeryToken]
        public IActionResult Logout()
        {
            Response.Cookies.Delete("plotnest_auth", new CookieOptions
            {
                Path = "/",
                Secure = HttpContext.Request.IsHttps,
                SameSite = SameSiteMode.Strict
            });
            return RedirectToAction(nameof(Login));
        }

        private CookieOptions CookieOptions() => new()
        {
            HttpOnly = true,
            Secure = HttpContext.Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            IsEssential = true,
            Expires = DateTimeOffset.UtcNow.AddHours(1),
            Path = "/"
        };

    }
}
