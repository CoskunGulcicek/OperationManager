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

[AbpAuthorize(PermissionNames.Pages_Customers)]
public class CustomerDestinationAppService : OpsManagerAppServiceBase, ICustomerDestinationAppService
{
    private readonly IRepository<CustomerDestination, Guid> _repository;
    private readonly IRepository<Customer, Guid> _customerRepository;

    public CustomerDestinationAppService(
        IRepository<CustomerDestination, Guid> repository,
        IRepository<Customer, Guid> customerRepository)
    {
        _repository = repository;
        _customerRepository = customerRepository;
    }

    public async Task<ListResultDto<CustomerDestinationDto>> GetByDestinationIdAsync(EntityDto<Guid> input)
    {
        var list = await _repository.GetAll()
            .Where(x => x.DestinationId == input.Id)
            .Join(_customerRepository.GetAll(),
                cd => cd.CustomerId,
                c => c.Id,
                (cd, c) => new CustomerDestinationDto
                {
                    Id = cd.Id,
                    CustomerId = cd.CustomerId,
                    DestinationId = cd.DestinationId,
                    CustomerName = c.Name,
                    CustomerSurName = c.SurName
                })
            .OrderBy(x => x.CustomerName)
            .ToListAsync();
        return new ListResultDto<CustomerDestinationDto>(list);
    }

    public async Task<CustomerDestinationDto> CreateAsync(CreateCustomerDestinationDto input)
    {
        // Check if already exists
        var exists = _repository.GetAll()
            .Any(x => x.CustomerId == input.CustomerId && x.DestinationId == input.DestinationId);
        if (exists)
        {
            throw new Abp.UI.UserFriendlyException("Bu müşteri zaten bu destinasyona eklenmiş.");
        }

        var entity = ObjectMapper.Map<CustomerDestination>(input);
        entity = await _repository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        
        var customer = await _customerRepository.GetAsync(input.CustomerId);
        return new CustomerDestinationDto
        {
            Id = entity.Id,
            CustomerId = entity.CustomerId,
            DestinationId = entity.DestinationId,
            CustomerName = customer.Name,
            CustomerSurName = customer.SurName
        };
    }

    public async Task DeleteAsync(EntityDto<Guid> input)
    {
        await _repository.DeleteAsync(input.Id);
    }
}

