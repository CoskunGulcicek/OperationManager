using Abp.Authorization;
using OpsManager.Authorization.Roles;
using OpsManager.Authorization.Users;

namespace OpsManager.Authorization;

public class PermissionChecker : PermissionChecker<Role, User>
{
    public PermissionChecker(UserManager userManager)
        : base(userManager)
    {
    }
}
