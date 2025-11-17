using Abp.AutoMapper;
using Abp.Modules;
using Abp.Reflection.Extensions;
using OpsManager.Authorization;

namespace OpsManager;

[DependsOn(
    typeof(OpsManagerCoreModule),
    typeof(AbpAutoMapperModule))]
public class OpsManagerApplicationModule : AbpModule
{
    public override void PreInitialize()
    {
        Configuration.Authorization.Providers.Add<OpsManagerAuthorizationProvider>();
    }

    public override void Initialize()
    {
        var thisAssembly = typeof(OpsManagerApplicationModule).GetAssembly();

        IocManager.RegisterAssemblyByConvention(thisAssembly);

        Configuration.Modules.AbpAutoMapper().Configurators.Add(
            // Scan the assembly for classes which inherit from AutoMapper.Profile
            cfg => cfg.AddMaps(thisAssembly)
        );
    }
}
