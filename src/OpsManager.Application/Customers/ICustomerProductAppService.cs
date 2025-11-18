using Abp.Application.Services;
using Abp.Application.Services.Dto;
using OpsManager.Customers.Dto;
using System;
using System.Threading.Tasks;

namespace OpsManager.Customers;

public interface ICustomerProductAppService : IApplicationService
{
    Task<CustomerProductDto> GetAsync(EntityDto<Guid> input);
    Task<PagedResultDto<CustomerProductDto>> GetListAsync(PagedResultRequestDto input);
    Task<ListResultDto<CustomerProductDto>> GetByCustomerIdAsync(EntityDto<Guid> input);
    Task<CustomerProductDto> CreateAsync(CreateCustomerProductDto input); // must be unique per (CustomerId, ProductId)
    Task<CustomerProductDto> UpdateAsync(UpdateCustomerProductDto input);
    Task DeleteAsync(EntityDto<Guid> input);
}
