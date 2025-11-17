using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Application.Services.Dto;
using Abp.Domain.Uow;
using OpsManager.Authorization;
using OpsManager.Destinations.Dto;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace OpsManager.Destinations;

[AbpAuthorize(PermissionNames.Pages_Destinations)]
public class DestinationAppService : OpsManagerAppServiceBase, IDestinationAppService
{
    private readonly IRepository<Destination, Guid> _repository;

    public DestinationAppService(IRepository<Destination, Guid> repository)
    {
        _repository = repository;
    }

    public async Task<DestinationDto> GetAsync(EntityDto<Guid> input)
    {
        var entity = await _repository.GetAsync(input.Id);
        return ObjectMapper.Map<DestinationDto>(entity);
    }

    [UnitOfWork]
    public virtual async Task<PagedResultDto<DestinationDto>> GetListAsync(PagedResultRequestDto input)
    {
        using (CurrentUnitOfWork.DisableFilter(AbpDataFilters.MayHaveTenant, AbpDataFilters.MustHaveTenant))
        {
            var query = _repository.GetAll();
            var total = query.Count();
            var list = query.OrderBy(x => x.Name).Skip(input.SkipCount).Take(input.MaxResultCount).ToList();
            return new PagedResultDto<DestinationDto>(total, list.Select(ObjectMapper.Map<DestinationDto>).ToList());
        }
    }

    public async Task<DestinationDto> CreateAsync(CreateDestinationDto input)
    {
        var entity = ObjectMapper.Map<Destination>(input);
        await _repository.InsertAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<DestinationDto>(entity);
    }

    public async Task<DestinationDto> UpdateAsync(DestinationDto input)
    {
        var entity = await _repository.GetAsync(input.Id);
        ObjectMapper.Map(input, entity);
        await _repository.UpdateAsync(entity);
        await CurrentUnitOfWork.SaveChangesAsync();
        return ObjectMapper.Map<DestinationDto>(entity);
    }

    public async Task DeleteAsync(EntityDto<Guid> input)
    {
        await _repository.DeleteAsync(input.Id);
    }
}
