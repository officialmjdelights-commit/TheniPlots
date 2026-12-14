namespace PlotLayout3D.Entities
{
    public class AppUser
    {
        public int Id { get; set; }
        public string FullName { get; set; } = ""; public string Email { get; set; } = "";
        public string PasswordHash { get; set; } = ""; public bool IsActive { get; set; } = true; public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    }
    public class Role
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";
        public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
        public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();
    }
    public class UserRole
    {
        public int UserId { get; set; }
        public AppUser User { get; set; } = null!;
        public int RoleId { get; set; }
        public Role Role { get; set; } = null!;
    }
    public class Permission
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";
        public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();
    }
    public class RolePermission
    {
        public int RoleId { get; set; }
        public Role Role { get; set; } = null!;
        public int PermissionId { get; set; }
        public Permission Permission { get; set; } = null!;
    }

}
