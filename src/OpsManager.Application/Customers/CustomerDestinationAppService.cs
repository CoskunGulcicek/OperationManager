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
    private readonly IRepository<CustomerProduct, Guid> _customerProductRepository;

    public CustomerDestinationAppService(
        IRepository<CustomerDestination, Guid> repository,
        IRepository<Customer, Guid> customerRepository,
        IRepository<CustomerProduct, Guid> customerProductRepository)
    {
        _repository = repository;
        _customerRepository = customerRepository;
        _customerProductRepository = customerProductRepository;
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
        // Check if already exists in same destination
        var exists = _repository.GetAll()
            .Any(x => x.CustomerId == input.CustomerId && x.DestinationId == input.DestinationId);
        if (exists)
        {
            throw new Abp.UI.UserFriendlyException("Bu müşteri zaten bu destinasyona eklenmiş.");
        }

        // Bir müşteri sadece 1 destinasyona eklenebilir - eski destinasyon kaydını sil
        var existingDestination = await _repository.GetAll()
            .Where(x => x.CustomerId == input.CustomerId)
            .FirstOrDefaultAsync();
        
        if (existingDestination != null)
        {
            // Önce müşteriye ait tüm ürünleri sil
            var customerProducts = await _customerProductRepository.GetAll()
                .Where(x => x.CustomerId == input.CustomerId)
                .ToListAsync();
            
            foreach (var cp in customerProducts)
            {
                await _customerProductRepository.DeleteAsync(cp);
            }
            
            // Eski destinasyon kaydını sil
            await _repository.DeleteAsync(existingDestination);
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
        var entity = await _repository.GetAsync(input.Id);
        var customerId = entity.CustomerId;
        
        // Müşteriye ait tüm ürünleri sil
        var customerProducts = await _customerProductRepository.GetAll()
            .Where(x => x.CustomerId == customerId)
            .ToListAsync();
        
        foreach (var cp in customerProducts)
        {
            await _customerProductRepository.DeleteAsync(cp);
        }
        
        // CustomerDestination kaydını sil
        await _repository.DeleteAsync(input.Id);
    }

    public async Task DeleteByDestinationIdAsync(EntityDto<Guid> input)
    {
        var destinationId = input.Id;
        
        // Bu destinasyona bağlı tüm müşterileri bul
        var customerDestinations = await _repository.GetAll()
            .Where(x => x.DestinationId == destinationId)
            .ToListAsync();
        
        // Her müşteri için ürünleri ve CustomerDestination kaydını sil
        foreach (var cd in customerDestinations)
        {
            // Müşteriye ait tüm ürünleri sil
            var customerProducts = await _customerProductRepository.GetAll()
                .Where(x => x.CustomerId == cd.CustomerId)
                .ToListAsync();
            
            foreach (var cp in customerProducts)
            {
                await _customerProductRepository.DeleteAsync(cp);
            }
            
            // CustomerDestination kaydını sil
            await _repository.DeleteAsync(cd);
        }
    }
}

