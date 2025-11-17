using Abp.AspNetCore.Mvc.Authorization;
using OpsManager.Controllers;
using Microsoft.AspNetCore.Mvc;

namespace OpsManager.Web.Controllers;

[AbpMvcAuthorize]
public class AboutController : OpsManagerControllerBase
{
    public ActionResult Index()
    {
        return View();
    }
}
