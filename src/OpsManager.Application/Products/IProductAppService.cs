using Abp.Application.Services;
using Abp.Application.Services.Dto;
using OpsManager.Products.Dto;
using System;
using System.Threading.Tasks;

namespace OpsManager.Products;

public interface IProductAppService : IApplicationService
{
    Task<ProductDto> GetAsync(EntityDto<Guid> input);
    Task<PagedResultDto<ProductDto>> GetListAsync(PagedResultRequestDto input);
    Task<ProductDto> CreateAsync(CreateProductDto input);
    Task<ProductDto> UpdateAsync(UpdateProductDto input);
    Task DeleteAsync(EntityDto<Guid> input);
}
