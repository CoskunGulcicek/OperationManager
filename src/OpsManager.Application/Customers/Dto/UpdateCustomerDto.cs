using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Customers.Dto;

[AutoMapTo(typeof(Customer))]
public class UpdateCustomerDto : IEntityDto<Guid>
{
    public Guid Id { get; set; }

    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [StringLength(128)]
    public string SurName { get; set; }

    public Guid? ListId { get; set; }
}
