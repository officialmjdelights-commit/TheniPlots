using Microsoft.EntityFrameworkCore;
using PlotLayout3D.Entities;
using System.Data;
using System.Security;

namespace PlotLayout3D.Data
{
    public class PlotNestDBContext(DbContextOptions<PlotNestDBContext> options) : DbContext(options)
    {
        public DbSet<AppUser> Users => Set<AppUser>(); public DbSet<Role> Roles => Set<Role>(); public DbSet<UserRole> UserRoles => Set<UserRole>();
        public DbSet<Permission> Permissions => Set<Permission>(); public DbSet<RolePermission> RolePermissions => Set<RolePermission>(); public DbSet<Plot> Plots => Set<Plot>();
        protected override void OnModelCreating(ModelBuilder b)
        {
            b.Entity<UserRole>().ToTable("UserRole"); b.Entity<Permission>().ToTable("Permission"); b.Entity<RolePermission>().ToTable("RolePermission");
            b.Entity<AppUser>().HasIndex(x => x.Email).IsUnique(); b.Entity<Permission>().HasIndex(x => x.Name).IsUnique(); b.Entity<Role>().HasIndex(x => x.Name).IsUnique();
            b.Entity<UserRole>().HasKey(x => new { x.UserId, x.RoleId }); b.Entity<UserRole>().HasOne(x => x.User).WithMany(x => x.UserRoles).HasForeignKey(x => x.UserId);
            b.Entity<UserRole>().HasOne(x => x.Role).WithMany(x => x.UserRoles).HasForeignKey(x => x.RoleId);
            b.Entity<RolePermission>().HasKey(x => new { x.RoleId, x.PermissionId });
            b.Entity<RolePermission>().HasOne(x => x.Role).WithMany(x => x.RolePermissions).HasForeignKey(x => x.RoleId);
            b.Entity<RolePermission>().HasOne(x => x.Permission).WithMany(x => x.RolePermissions).HasForeignKey(x => x.PermissionId);
            b.Entity<Plot>().Property(x => x.Price).HasPrecision(18, 2); b.Entity<Plot>().Property(x => x.AreaSqFt).HasPrecision(12, 2);
        }
    }
}
