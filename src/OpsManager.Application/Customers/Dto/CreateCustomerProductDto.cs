using Abp.AutoMapper;
using System;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Customers.Dto;

[AutoMapTo(typeof(CustomerProduct))]
public class CreateCustomerProductDto
{
    [Required]
    public Guid CustomerId { get; set; }

    [Required]
    public Guid ProductId { get; set; }

    [StringLength(256)]
    public string ProductName { get; set; }

    public int Quantity { get; set; }

    [StringLength(50)]
    public string Unit { get; set; } // kg/adet/kasa
}
