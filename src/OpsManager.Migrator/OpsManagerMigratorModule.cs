using Abp.Events.Bus;
using Abp.Modules;
using Abp.Reflection.Extensions;
using OpsManager.Configuration;
using OpsManager.EntityFrameworkCore;
using OpsManager.Migrator.DependencyInjection;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;

namespace OpsManager.Migrator;

[DependsOn(typeof(OpsManagerEntityFrameworkModule))]
public class OpsManagerMigratorModule : AbpModule
{
    private readonly IConfigurationRoot _appConfiguration;

    public OpsManagerMigratorModule(OpsManagerEntityFrameworkModule abpProjectNameEntityFrameworkModule)
    {
        abpProjectNameEntityFrameworkModule.SkipDbSeed = true;

        _appConfiguration = AppConfigurations.Get(
            typeof(OpsManagerMigratorModule).GetAssembly().GetDirectoryPathOrNull()
        );
    }

    public override void PreInitialize()
    {
        Configuration.DefaultNameOrConnectionString = _appConfiguration.GetConnectionString(
            OpsManagerConsts.ConnectionStringName
        );

        Configuration.BackgroundJobs.IsJobExecutionEnabled = false;
        Configuration.ReplaceService(
            typeof(IEventBus),
            () => IocManager.IocContainer.Register(
                Component.For<IEventBus>().Instance(NullEventBus.Instance)
            )
        );
    }

    public override void Initialize()
    {
        IocManager.RegisterAssemblyByConvention(typeof(OpsManagerMigratorModule).GetAssembly());
        ServiceCollectionRegistrar.Register(IocManager);
    }
}
