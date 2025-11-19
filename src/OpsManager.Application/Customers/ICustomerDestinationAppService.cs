using Abp.Application.Services;
using Abp.Application.Services.Dto;
using OpsManager.Customers.Dto;
using System;
using System.Threading.Tasks;

namespace OpsManager.Customers;

public interface ICustomerDestinationAppService : IApplicationService
{
    Task<ListResultDto<CustomerDestinationDto>> GetByDestinationIdAsync(EntityDto<Guid> input);
    Task<CustomerDestinationDto> CreateAsync(CreateCustomerDestinationDto input);
    Task DeleteAsync(EntityDto<Guid> input);
    Task DeleteByDestinationIdAsync(EntityDto<Guid> input);
}

