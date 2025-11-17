using Abp.AspNetCore.Mvc.Authorization;
using OpsManager.Controllers;
using Microsoft.AspNetCore.Mvc;

namespace OpsManager.Web.Controllers;

[AbpMvcAuthorize]
public class HomeController : OpsManagerControllerBase
{
    public ActionResult Index()
    {
        return View();
    }
}
