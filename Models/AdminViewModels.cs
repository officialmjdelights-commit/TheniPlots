using System.ComponentModel.DataAnnotations;

namespace PlotLayout3D.Models;

public class CreateUserViewModel
{
    [Required, StringLength(120)] 
    public string FullName { get; set; } = "";
    [Required, EmailAddress, StringLength(180)] 
    public string Email { get; set; } = "";
    [Required, MinLength(10)] 
    public string Password { get; set; } = "";
    [Required] 
    public int RoleId { get; set; }
}
public class CreateRoleViewModel
{
    [Required, StringLength(60)] 
    public string Name { get; set; } = "";
    [StringLength(250)] 
    public string Description { get; set; } = "";
}
