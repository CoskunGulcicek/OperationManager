using Abp.Application.Navigation;
using Abp.Authorization;
using Abp.Localization;
using OpsManager.Authorization;

namespace OpsManager.Web.Startup;

/// <summary>
/// This class defines menus for the application.
/// </summary>
public class OpsManagerNavigationProvider : NavigationProvider
{
    public override void SetNavigation(INavigationProviderContext context)
    {
        context.Manager.MainMenu
            .AddItem(
                new MenuItemDefinition(
                    PageNames.Home,
                    L("HomePage"),
                    url: "",
                    icon: "fas fa-home",
                    requiresAuthentication: true
                )
            )
            .AddItem(
                new MenuItemDefinition(
                    PageNames.Users,
                    L("Users"),
                    url: "Users",
                    icon: "fas fa-users",
                    permissionDependency: new SimplePermissionDependency(PermissionNames.Pages_Users)
                )
            )
            .AddItem(
                new MenuItemDefinition(
                    PageNames.Roles,
                    L("Roles"),
                    url: "Roles",
                    icon: "fas fa-theater-masks",
                    permissionDependency: new SimplePermissionDependency(PermissionNames.Pages_Roles)
                )
            )
            .AddItem(
                new MenuItemDefinition(
                    "Products",
                    L("Products"),
                    url: "Products",
                    icon: "fas fa-box",
                    permissionDependency: new SimplePermissionDependency(PermissionNames.Pages_Products)
                )
            )
            .AddItem(
                new MenuItemDefinition(
                    "Destinations",
                    L("Destinations"),
                    url: "Destinations",
                    icon: "fas fa-map-marker-alt",
                    permissionDependency: new SimplePermissionDependency(PermissionNames.Pages_Destinations)
                )
            )
            .AddItem(
                new MenuItemDefinition(
                    "Customers",
                    L("Customers"),
                    url: "Customers",
                    icon: "fas fa-user",
                    permissionDependency: new SimplePermissionDependency(PermissionNames.Pages_Customers)
                )
            );
    }

    private static ILocalizableString L(string name)
    {
        return new LocalizableString(name, OpsManagerConsts.LocalizationSourceName);
    }
}