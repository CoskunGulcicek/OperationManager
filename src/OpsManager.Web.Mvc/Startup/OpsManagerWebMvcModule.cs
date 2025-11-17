using Abp.Modules;
using Abp.Reflection.Extensions;
using OpsManager.Configuration;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace OpsManager.Web.Startup;

[DependsOn(typeof(OpsManagerWebCoreModule))]
public class OpsManagerWebMvcModule : AbpModule
{
    private readonly IWebHostEnvironment _env;
    private readonly IConfigurationRoot _appConfiguration;

    public OpsManagerWebMvcModule(IWebHostEnvironment env)
    {
        _env = env;
        _appConfiguration = env.GetAppConfiguration();
    }

    public override void PreInitialize()
    {
        Configuration.Navigation.Providers.Add<OpsManagerNavigationProvider>();
    }

    public override void Initialize()
    {
        IocManager.RegisterAssemblyByConvention(typeof(OpsManagerWebMvcModule).GetAssembly());
    }
}
