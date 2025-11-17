using OpsManager.Roles.Dto;
using System.Collections.Generic;

namespace OpsManager.Web.Models.Users;

public class UserListViewModel
{
    public IReadOnlyList<RoleDto> Roles { get; set; }
}
