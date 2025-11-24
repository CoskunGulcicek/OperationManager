using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;

namespace OpsManager.Customers.Dto;

[AutoMapFrom(typeof(CustomerDestination))]
public class CustomerDestinationDto : EntityDto<Guid>
{
    public Guid CustomerId { get; set; }
    public Guid DestinationId { get; set; }
    public string CustomerName { get; set; }
    public string CustomerSurName { get; set; }
}


