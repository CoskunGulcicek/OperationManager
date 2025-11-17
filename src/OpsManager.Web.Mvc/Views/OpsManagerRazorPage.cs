using Abp.AspNetCore.Mvc.Views;
using Abp.Runtime.Session;
using Microsoft.AspNetCore.Mvc.Razor.Internal;

namespace OpsManager.Web.Views;

public abstract class OpsManagerRazorPage<TModel> : AbpRazorPage<TModel>
{
    [RazorInject]
    public IAbpSession AbpSession { get; set; }

    protected OpsManagerRazorPage()
    {
        LocalizationSourceName = OpsManagerConsts.LocalizationSourceName;
    }
}
