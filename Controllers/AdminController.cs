using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PlotLayout3D.Data;
using PlotLayout3D.Entities;
using PlotLayout3D.Models;

namespace PlotLayout3D.Controllers
{
    [Authorize(Roles = "Admin")]
    public class AdminController : Controller
    {
        private readonly PlotNestDBContext _db;
        public AdminController(PlotNestDBContext db)
        {
            _db = db;
        }
        private readonly PasswordHasher<AppUser> passwordHasher = new();

        public async Task<IActionResult> Users()
        {
            ViewBag.Roles = await _db.Roles.AsNoTracking().OrderBy(r => r.Name).ToListAsync();
            ViewBag.Permissions = await _db.Permissions.Include(p => p.RolePermissions).ThenInclude(rp => rp.Role).AsNoTracking().ToListAsync();
            return View(await _db.Users.Include(u => u.UserRoles).ThenInclude(ur => ur.Role).AsNoTracking().OrderBy(u => u.FullName).ToListAsync());
        }

        [HttpGet]
        public async Task<IActionResult> CreateUser()
        {
            ViewBag.Roles = await _db.Roles.AsNoTracking().OrderBy(r => r.Name).ToListAsync();
            return View(new CreateUserViewModel());
        }

        [HttpPost, ValidateAntiForgeryToken]
        public async Task<IActionResult> CreateUser(CreateUserViewModel model)
        {
            ViewBag.Roles = await _db.Roles.AsNoTracking().OrderBy(r => r.Name).ToListAsync();
            if (!ModelState.IsValid) return View(model);
            if (await _db.Users.AnyAsync(u => u.Email == model.Email.Trim())) { ModelState.AddModelError(nameof(model.Email), "An account with this email already exists."); return View(model); }
            var role = await _db.Roles.FindAsync(model.RoleId); if (role is null) { ModelState.AddModelError(nameof(model.RoleId), "Select a valid role."); return View(model); }
            var user = new AppUser { FullName = model.FullName.Trim(), Email = model.Email.Trim().ToLowerInvariant(), IsActive = true }; user.PasswordHash = passwordHasher.HashPassword(user, model.Password); _db.Users.Add(user); await _db.SaveChangesAsync(); _db.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id }); await _db.SaveChangesAsync(); TempData["Success"] = "User account created successfully."; return RedirectToAction(nameof(Users));
        }

        [HttpGet]
        public async Task<IActionResult> Roles()
        {
            ViewBag.Permissions = await _db.Permissions.AsNoTracking().OrderBy(p => p.Name).ToListAsync();
            return View(await _db.Roles.Include(r => r.UserRoles).Include(r => r.RolePermissions).ThenInclude(rp => rp.Permission).AsNoTracking().OrderBy(r => r.Name).ToListAsync());
        }

        [HttpGet]
        public async Task<IActionResult> CreateRole()
        {
            return View(new CreateRoleViewModel());
        }

        [HttpPost, ValidateAntiForgeryToken]
        public async Task<IActionResult> CreateRole(CreateRoleViewModel model)
        {
            if (!ModelState.IsValid)
                return View(model);
            var name = model.Name.Trim();
            if (await _db.Roles.AnyAsync(r => r.Name == name))
            {
                ModelState.AddModelError(nameof(model.Name), "This role already exists.");
                return View(model);
            }
            _db.Roles.Add(new Role { Name = name, Description = (model.Description ?? "").Trim() });
            await _db.SaveChangesAsync(); TempData["Success"] = "Role created successfully.";
            return RedirectToAction(nameof(Roles));
        }

        [HttpPost, ValidateAntiForgeryToken]
        public async Task<IActionResult> SetRole(int userId, int roleId)
        {
            if (userId == int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value))
            {
                TempData["Error"] = "You cannot change your own role.";
                return RedirectToAction(nameof(Users));
            }
            var user = await _db.Users.Include(u => u.UserRoles).FirstOrDefaultAsync(u => u.Id == userId);
            var role = await _db.Roles.FindAsync(roleId);
            if (user is null || role is null) return NotFound();
            if (user.UserRoles.Count > 0)
            {
                var current = user.UserRoles.First();
                current.RoleId = role.Id;
                foreach (var extra in user.UserRoles.Skip(1).ToList()) _db.UserRoles.Remove(extra);
            }
            else
            {
                user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id });
            }
            await _db.SaveChangesAsync(); TempData["Success"] = "User role updated.";
            return RedirectToAction(nameof(Users));
        }

        [HttpPost, ValidateAntiForgeryToken]
        public async Task<IActionResult> TogglePermission(int roleId, int permissionId)
        {
            var role = await _db.Roles.FindAsync(roleId);
            var permission = await _db.Permissions.FindAsync(permissionId);
            if (role is null || permission is null) return NotFound();
            var assignment = await _db.RolePermissions.FindAsync(roleId, permissionId);
            if (assignment is null)
            {
                _db.RolePermissions.Add(new RolePermission
                {
                    RoleId = roleId,
                    PermissionId = permissionId
                });
            }
            else
            {
                _db.RolePermissions.Remove(assignment);
            }
            await _db.SaveChangesAsync();
            TempData["Success"] = "Role permissions updated.";
            return RedirectToAction(nameof(Users));
        }

        [HttpPost, ValidateAntiForgeryToken]
        public async Task<IActionResult> ToggleUser(int id)
        {
            var user = await _db.Users.FindAsync(id);
            if (user is null) return NotFound();
            user.IsActive = !user.IsActive;
            await _db.SaveChangesAsync();
            return RedirectToAction(nameof(Users));
        }
    }
}
