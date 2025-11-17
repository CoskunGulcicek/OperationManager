using Abp.AspNetCore.Mvc.ViewComponents;

namespace OpsManager.Web.Views;

public abstract class OpsManagerViewComponent : AbpViewComponent
{
    protected OpsManagerViewComponent()
    {
        LocalizationSourceName = OpsManagerConsts.LocalizationSourceName;
    }
}
