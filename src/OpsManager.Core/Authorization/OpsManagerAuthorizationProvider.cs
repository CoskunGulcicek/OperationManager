using Abp.Authorization;
using Abp.Localization;
using Abp.MultiTenancy;

namespace OpsManager.Authorization;

public class OpsManagerAuthorizationProvider : AuthorizationProvider
{
    public override void SetPermissions(IPermissionDefinitionContext context)
    {
        context.CreatePermission(PermissionNames.Pages_Users, L("Users"));
        context.CreatePermission(PermissionNames.Pages_Users_Activation, L("UsersActivation"));
        context.CreatePermission(PermissionNames.Pages_Roles, L("Roles"));
        context.CreatePermission(PermissionNames.Pages_Tenants, L("Tenants"), multiTenancySides: MultiTenancySides.Host);
        context.CreatePermission(PermissionNames.Pages_Products, L("Products"));
        context.CreatePermission(PermissionNames.Pages_Destinations, L("Destinations"));
        context.CreatePermission(PermissionNames.Pages_Customers, L("Customers"));
        context.CreatePermission(PermissionNames.Pages_CustomerProducts, L("CustomerProducts"));
    }

    private static ILocalizableString L(string name)
    {
        return new LocalizableString(name, OpsManagerConsts.LocalizationSourceName);
    }
}
