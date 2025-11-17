using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Application.Services.Dto;
using Abp.Domain.Uow;
using OpsManager.Authorization;
using OpsManager.Customers.Dto;
using OpsManager.Products;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace OpsManager.Customers;

[AbpAuthorize(PermissionNames.Pages_Customers)]
public class CustomerAppService : OpsManagerAppServiceBase, ICustomerAppService
{
    private readonly IRepository<Customer, Guid> _repository;
    private readonly IRepository<CustomerProduct, Guid> _customerProductRepository;
    private readonly IRepository<Product, Guid> _productRepository;

    public CustomerAppService(IRepository<Customer, Guid> repository, IRepository<CustomerProduct, Guid> customerProductRepository, IRepository<Product, Guid> productRepository)
    {
        _repository = repository;
        _customerProductRepository = customerProductRepository;
        _productRepository = productRepository;
    }

    public async Task<CustomerDto> GetAsync(EntityDto<Guid> input)
    {
        var entity = await _repository.GetAsync(input.Id);
        return ObjectMapper.Map<CustomerDto>(entity);
    }

    [UnitOfWork]
    public virtual async Task<PagedResultDto<CustomerDto>> GetListAsync(GetCustomersInput input)
    {
        using (CurrentUnitOfWork.DisableFilter(AbpDataFilters.MayHaveTenant, AbpDataFilters.MustHaveTenant))
        {
            var query = _repository.GetAll();
            if (input.ListId.HasValue)
            {
                query = query.Where(c => c.ListId == input.ListId.Value);
            }
            var total = query.Count();
            var list = query.OrderBy(x => x.Name).Skip(input.SkipCount).Take(input.MaxResultCount).ToList();
            return new PagedResultDto<CustomerDto>(total, list.Select(ObjectMapper.Map<CustomerDto>).ToList());
        }
    }

    public async Task<CustomerDto> CreateAsync(CreateCustomerDto input)
    {
        var entity = ObjectMapper.Map<Customer>(input);
        await _repository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<CustomerDto>(entity);
    }

    public async Task<CustomerDto> UpdateAsync(UpdateCustomerDto input)
    {
        var entity = await _repository.GetAsync(input.Id);
        ObjectMapper.Map(input, entity);
        await _repository.UpdateAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<CustomerDto>(entity);
    }

    public async Task DeleteAsync(EntityDto<Guid> input)
    {
        await _repository.DeleteAsync(input.Id);
    }

    public async Task AssignDestinationAsync(Guid customerId, Guid destinationId)
    {
        var entity = await _repository.GetAsync(customerId);
        entity.ListId = destinationId;
        await _repository.UpdateAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
    }

    public async Task<CustomerDto> AssignProduct(AssignProductInput input)
    {
        var exists = _customerProductRepository.GetAll().Any(x => x.CustomerId == input.CustomerId && x.ProductId == input.ProductId);
        if (exists) throw new Abp.UI.UserFriendlyException("Product already assigned to customer");

        await _productRepository.GetAsync(input.ProductId); // validate product exists

        var customerProduct = new CustomerProduct
        {
            CustomerId = input.CustomerId,
            ProductId = input.ProductId,
            ProductName = input.ProductName,
            Quantity = input.Quantity
        };

        await _customerProductRepository.InsertAsync(customerProduct);
        await CurrentUnitOfWork.SaveChangesAsync();

        var customer = await _repository.GetAsync(input.CustomerId);
        return ObjectMapper.Map<CustomerDto>(customer);
    }
}
