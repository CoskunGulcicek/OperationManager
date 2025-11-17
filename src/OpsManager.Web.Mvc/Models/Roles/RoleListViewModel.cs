using OpsManager.Roles.Dto;
using System.Collections.Generic;

namespace OpsManager.Web.Models.Roles;

public class RoleListViewModel
{
    public IReadOnlyList<PermissionDto> Permissions { get; set; }
}
