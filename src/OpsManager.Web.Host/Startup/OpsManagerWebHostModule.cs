using Abp.Modules;
using Abp.Reflection.Extensions;
using OpsManager.Configuration;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace OpsManager.Web.Host.Startup
{
    [DependsOn(
       typeof(OpsManagerWebCoreModule))]
    public class OpsManagerWebHostModule : AbpModule
    {
        private readonly IWebHostEnvironment _env;
        private readonly IConfigurationRoot _appConfiguration;

        public OpsManagerWebHostModule(IWebHostEnvironment env)
        {
            _env = env;
            _appConfiguration = env.GetAppConfiguration();
        }

        public override void Initialize()
        {
            IocManager.RegisterAssemblyByConvention(typeof(OpsManagerWebHostModule).GetAssembly());
        }
    }
}
