using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;

namespace OpsManager.Customers.Dto;

[AutoMapFrom(typeof(Customer))]
public class CustomerDto : EntityDto<Guid>
{
    public string Name { get; set; }
    public string SurName { get; set; }
    public Guid? ListId { get; set; }
}
