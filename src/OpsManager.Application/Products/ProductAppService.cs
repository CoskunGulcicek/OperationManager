using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Application.Services.Dto;
using Abp.Domain.Uow;
using Abp.UI;
using OpsManager.Authorization;
using OpsManager.Products.Dto;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace OpsManager.Products;

[AbpAuthorize(PermissionNames.Pages_Products)]
public class ProductAppService : OpsManagerAppServiceBase, IProductAppService
{
    private static readonly string[] AllowedCategories = new[] { "Sebze", "Paket", "Soslar ve Süt Ürünleri", "İçecek", "Temizlik" };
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
        input.Category = NormalizeAndValidateCategory(input.Category);

        var entity = ObjectMapper.Map<Product>(input);
        await _repository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<ProductDto>(entity);
    }

    public async Task<ProductDto> UpdateAsync(UpdateProductDto input)
    {
        input.Category = NormalizeAndValidateCategory(input.Category);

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

    private string NormalizeAndValidateCategory(string category)
    {
        if (string.IsNullOrWhiteSpace(category))
        {
            throw new UserFriendlyException("Kategori seçmek zorunludur.");
        }

        var normalized = AllowedCategories.FirstOrDefault(c => c.Equals(category.Trim(), StringComparison.OrdinalIgnoreCase));
        if (normalized == null)
        {
            throw new UserFriendlyException("Kategori yalnızca Sebze, Paket, Soslar ve Süt Ürünleri, İçecek veya Temizlik olabilir.");
        }

        return normalized;
    }
}
