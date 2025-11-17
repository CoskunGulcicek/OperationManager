using Abp.Application.Services;
using OpsManager.MultiTenancy.Dto;

namespace OpsManager.MultiTenancy;

public interface ITenantAppService : IAsyncCrudAppService<TenantDto, int, PagedTenantResultRequestDto, CreateTenantDto, TenantDto>
{
}

