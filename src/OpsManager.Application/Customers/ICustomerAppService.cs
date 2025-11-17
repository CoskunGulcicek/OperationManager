using Abp.Application.Services;
using Abp.Application.Services.Dto;
using OpsManager.Customers.Dto;
using System;
using System.Threading.Tasks;

namespace OpsManager.Customers;

public interface ICustomerAppService : IApplicationService
{
    Task<CustomerDto> GetAsync(EntityDto<Guid> input);
    Task<PagedResultDto<CustomerDto>> GetListAsync(GetCustomersInput input);
    Task<CustomerDto> CreateAsync(CreateCustomerDto input);
    Task<CustomerDto> UpdateAsync(UpdateCustomerDto input);
    Task DeleteAsync(EntityDto<Guid> input);
    Task AssignDestinationAsync(Guid customerId, Guid destinationId);
    Task<CustomerDto> AssignProduct(AssignProductInput input);
}
