using Abp.AspNetCore.Mvc.Authorization;
using Microsoft.AspNetCore.Mvc;
using OpsManager.Authorization;
using OpsManager.Controllers;

namespace OpsManager.Web.Controllers;

[AbpMvcAuthorize(PermissionNames.Pages_Products)]
public class ProductsController : OpsManagerControllerBase
{
    public ActionResult Index()
    {
        return View();
    }
}
