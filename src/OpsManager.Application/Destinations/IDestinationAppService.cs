using Abp.Application.Services;
using Abp.Application.Services.Dto;
using OpsManager.Destinations.Dto;
using System;
using System.Threading.Tasks;

namespace OpsManager.Destinations;

public interface IDestinationAppService : IApplicationService
{
    Task<DestinationDto> GetAsync(EntityDto<Guid> input);
    Task<PagedResultDto<DestinationDto>> GetListAsync(PagedResultRequestDto input);
    Task<DestinationDto> CreateAsync(CreateDestinationDto input);
    Task<DestinationDto> UpdateAsync(DestinationDto input);
    Task DeleteAsync(EntityDto<Guid> input);
}
