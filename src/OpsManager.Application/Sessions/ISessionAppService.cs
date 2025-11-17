using Abp.Application.Services;
using OpsManager.Sessions.Dto;
using System.Threading.Tasks;

namespace OpsManager.Sessions;

public interface ISessionAppService : IApplicationService
{
    Task<GetCurrentLoginInformationsOutput> GetCurrentLoginInformations();
}
