using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;

namespace OpsManager.Customers.Dto;

[AutoMapFrom(typeof(CustomerProduct))]
public class CustomerProductDto : EntityDto<Guid>
{
    public Guid CustomerId { get; set; }
    public Guid ProductId { get; set; }
    public string ProductName { get; set; }
    public int Quantity { get; set; }
    public string Unit { get; set; }
}
