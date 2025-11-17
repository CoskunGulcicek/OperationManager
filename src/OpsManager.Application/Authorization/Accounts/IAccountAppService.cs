using Abp.Application.Services;
using OpsManager.Authorization.Accounts.Dto;
using System.Threading.Tasks;

namespace OpsManager.Authorization.Accounts;

public interface IAccountAppService : IApplicationService
{
    Task<IsTenantAvailableOutput> IsTenantAvailable(IsTenantAvailableInput input);

    Task<RegisterOutput> Register(RegisterInput input);
}
