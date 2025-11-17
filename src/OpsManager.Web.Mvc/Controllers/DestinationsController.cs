using Abp.AspNetCore.Mvc.Authorization;
using Microsoft.AspNetCore.Mvc;
using OpsManager.Authorization;
using OpsManager.Controllers;

namespace OpsManager.Web.Controllers;

[AbpMvcAuthorize(PermissionNames.Pages_Destinations)]
public class DestinationsController : OpsManagerControllerBase
{
    public ActionResult Index()
    {
        return View();
    }
}
