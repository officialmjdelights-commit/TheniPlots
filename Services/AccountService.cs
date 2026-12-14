using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PlotLayout3D.Data;
using PlotLayout3D.Entities;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace PlotLayout3D.Services;


public interface IAccountService
{
    Task<(AppUser User, string Token)> LoginAsync(string email, string password);
    Task<(bool Success, string Error)> RegisterAsync(string name, string email, string password);
    Task<string> CreateTokenAsync(AppUser user);
}


public class AccountService(PlotNestDBContext db, IConfiguration configuration) : IAccountService
{
    private readonly PasswordHasher<AppUser> hasher = new();
    public async Task<(AppUser User, string Token)> LoginAsync(string email, string password)
    {
        var user = await db.Users.Include(x => x.UserRoles).ThenInclude(x => x.Role).FirstOrDefaultAsync(x => x.Email == email && x.IsActive);
        if (user is null || hasher.VerifyHashedPassword(user, user.PasswordHash, password) == PasswordVerificationResult.Failed) return (null, null);
        return (user, await CreateTokenAsync(user));
    }
    public async Task<(bool Success, string Error)> RegisterAsync(string name, string email, string password)
    {
        if (await db.Users.AnyAsync(x => x.Email == email)) return (false, "An account with this email already exists.");
        var role = await db.Roles.SingleAsync(x => x.Name == "User"); 
        var user = new AppUser { FullName = name, Email = email }; 
        user.PasswordHash = hasher.HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
        db.UserRoles.Add(new UserRole
        {
            UserId = user.Id,
            RoleId = role.Id
        });
        await db.SaveChangesAsync();
        return (true, null);
    }
    public async Task<string> CreateTokenAsync(AppUser user)
    {
        var roles = await db.UserRoles.Where(x => x.UserId == user.Id).Select(x => x.Role.Name).ToListAsync();
        var claims = new List<Claim> {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Email, user.Email)
        };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));
        var permissions = await db.RolePermissions.Where(x => x.Role.UserRoles.Any(ur => ur.UserId == user.Id)).Select(x => x.Permission.Name).Distinct().ToListAsync();
        claims.AddRange(permissions.Select(p => new Claim("permission", p)));
        var section = configuration.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(section["Secret"]!));
        var token = new JwtSecurityToken(section["Issuer"], section["Audience"], claims, expires: DateTime.UtcNow.AddMinutes(int.Parse(section["ExpiryMinutes"]!)), signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
