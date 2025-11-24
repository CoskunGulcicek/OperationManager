using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Customers.Dto;

[AutoMapTo(typeof(CustomerProduct))]
public class UpdateCustomerProductDto : IEntityDto<Guid>
{
    public Guid Id { get; set; }
    
    public int Quantity { get; set; }
    
    [StringLength(50)]
    public string Unit { get; set; } // kg/adet/kasa
}


