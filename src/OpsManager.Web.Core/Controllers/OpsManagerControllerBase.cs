using Abp.AspNetCore.Mvc.Controllers;
using Abp.IdentityFramework;
using Microsoft.AspNetCore.Identity;

namespace OpsManager.Controllers
{
    public abstract class OpsManagerControllerBase : AbpController
    {
        protected OpsManagerControllerBase()
        {
            LocalizationSourceName = OpsManagerConsts.LocalizationSourceName;
        }

        protected void CheckErrors(IdentityResult identityResult)
        {
            identityResult.CheckErrors(LocalizationManager);
        }
    }
}
