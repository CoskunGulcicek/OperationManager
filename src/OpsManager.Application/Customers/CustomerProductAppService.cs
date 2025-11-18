using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Application.Services.Dto;
using OpsManager.Authorization;
using OpsManager.Customers.Dto;
using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

namespace OpsManager.Customers;

[AbpAuthorize(PermissionNames.Pages_CustomerProducts)]
public class CustomerProductAppService : OpsManagerAppServiceBase, ICustomerProductAppService
{
    private readonly IRepository<CustomerProduct, Guid> _repository;

    public CustomerProductAppService(IRepository<CustomerProduct, Guid> repository)
    {
        _repository = repository;
    }

    public async Task<CustomerProductDto> GetAsync(EntityDto<Guid> input)
    {
        var entity = await _repository.GetAsync(input.Id);
        return ObjectMapper.Map<CustomerProductDto>(entity);
    }

    public async Task<PagedResultDto<CustomerProductDto>> GetListAsync(PagedResultRequestDto input)
    {
        var query = _repository.GetAll();
        var total = query.Count();
        var list = query.OrderBy(x => x.CreationTime).Skip(input.SkipCount).Take(input.MaxResultCount).ToList();
        return new PagedResultDto<CustomerProductDto>(total, list.Select(ObjectMapper.Map<CustomerProductDto>).ToList());
    }

    public async Task<ListResultDto<CustomerProductDto>> GetByCustomerIdAsync(EntityDto<Guid> input)
    {
        var list = await _repository.GetAll()
            .Where(x => x.CustomerId == input.Id)
            .OrderBy(x => x.ProductName)
            .ToListAsync();
        return new ListResultDto<CustomerProductDto>(list.Select(ObjectMapper.Map<CustomerProductDto>).ToList());
    }

    public async Task<CustomerProductDto> CreateAsync(CreateCustomerProductDto input)
    {
        // uniqueness: one product per customer only once
        var exists = _repository.GetAll().Any(x => x.CustomerId == input.CustomerId && x.ProductId == input.ProductId);
        if (exists)
        {
            throw new Abp.UI.UserFriendlyException("This product is already assigned to the customer.");
        }

        var entity = ObjectMapper.Map<CustomerProduct>(input);
        entity = await _repository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<CustomerProductDto>(entity);
    }

    public async Task<CustomerProductDto> UpdateAsync(UpdateCustomerProductDto input)
    {
        var entity = await _repository.GetAsync(input.Id);
        entity.Quantity = input.Quantity;
        entity.Unit = input.Unit;
        await _repository.UpdateAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<CustomerProductDto>(entity);
    }

    public async Task DeleteAsync(EntityDto<Guid> input)
    {
        await _repository.DeleteAsync(input.Id);
    }
}
