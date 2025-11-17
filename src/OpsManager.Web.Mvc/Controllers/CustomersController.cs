using Abp.AspNetCore.Mvc.Authorization;
using Microsoft.AspNetCore.Mvc;
using OpsManager.Authorization;
using OpsManager.Controllers;

namespace OpsManager.Web.Controllers;

[AbpMvcAuthorize(PermissionNames.Pages_Customers)]
public class CustomersController : OpsManagerControllerBase
{
    public ActionResult Index()
    {
        return View();
    }
}
