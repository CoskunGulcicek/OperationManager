using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;

namespace OpsManager.Destinations.Dto;

[AutoMapFrom(typeof(Destination))]
[AutoMapTo(typeof(Destination))]
public class DestinationDto : EntityDto<Guid>
{
    public string Name { get; set; }
    public string Location { get; set; }
    public string Description { get; set; }
    public bool IsDefault { get; set; } // added
}
