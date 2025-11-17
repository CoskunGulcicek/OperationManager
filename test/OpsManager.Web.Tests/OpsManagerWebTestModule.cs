using Abp.AspNetCore;
using Abp.AspNetCore.TestBase;
using Abp.Modules;
using Abp.Reflection.Extensions;
using OpsManager.EntityFrameworkCore;
using OpsManager.Web.Startup;
using Microsoft.AspNetCore.Mvc.ApplicationParts;

namespace OpsManager.Web.Tests;

[DependsOn(
    typeof(OpsManagerWebMvcModule),
    typeof(AbpAspNetCoreTestBaseModule)
)]
public class OpsManagerWebTestModule : AbpModule
{
    public OpsManagerWebTestModule(OpsManagerEntityFrameworkModule abpProjectNameEntityFrameworkModule)
    {
        abpProjectNameEntityFrameworkModule.SkipDbContextRegistration = true;
    }

    public override void PreInitialize()
    {
        Configuration.UnitOfWork.IsTransactional = false; //EF Core InMemory DB does not support transactions.
    }

    public override void Initialize()
    {
        IocManager.RegisterAssemblyByConvention(typeof(OpsManagerWebTestModule).GetAssembly());
    }

    public override void PostInitialize()
    {
        IocManager.Resolve<ApplicationPartManager>()
            .AddApplicationPartsIfNotAddedBefore(typeof(OpsManagerWebMvcModule).Assembly);
    }
}