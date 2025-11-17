using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Application.Services.Dto;
using Abp.Domain.Uow;
using OpsManager.Authorization;
using OpsManager.Products.Dto;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace OpsManager.Products;

[AbpAuthorize(PermissionNames.Pages_Products)]
public class ProductAppService : OpsManagerAppServiceBase, IProductAppService
{
    private readonly IRepository<Product, Guid> _repository;

    public ProductAppService(IRepository<Product, Guid> repository)
    {
        _repository = repository;
    }

    public async Task<ProductDto> GetAsync(EntityDto<Guid> input)
    {
        var entity = await _repository.GetAsync(input.Id);
        return ObjectMapper.Map<ProductDto>(entity);
    }

    [UnitOfWork]
    public virtual async Task<PagedResultDto<ProductDto>> GetListAsync(PagedResultRequestDto input)
    {
        using (CurrentUnitOfWork.DisableFilter(AbpDataFilters.MayHaveTenant, AbpDataFilters.MustHaveTenant))
        {
            var query = _repository.GetAll();
            var totalCount = query.Count();
            var items = query
                .OrderBy(e => e.CreationTime)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount)
                .ToList();

            var dtoItems = items.Select(ObjectMapper.Map<ProductDto>).ToList();
            return new PagedResultDto<ProductDto>(totalCount, dtoItems);
        }
    }

    public async Task<ProductDto> CreateAsync(CreateProductDto input)
    {
        var entity = ObjectMapper.Map<Product>(input);
        await _repository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<ProductDto>(entity);
    }

    public async Task<ProductDto> UpdateAsync(UpdateProductDto input)
    {
        var entity = await _repository.GetAsync(input.Id);
        ObjectMapper.Map(input, entity);
        await _repository.UpdateAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<ProductDto>(entity);
    }

    public async Task DeleteAsync(EntityDto<Guid> input)
    {
        await _repository.DeleteAsync(input.Id);
    }
}
