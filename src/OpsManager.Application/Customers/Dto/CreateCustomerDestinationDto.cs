using Abp.AutoMapper;
using System;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Customers.Dto;

[AutoMapTo(typeof(CustomerDestination))]
public class CreateCustomerDestinationDto
{
    [Required]
    public Guid CustomerId { get; set; }
    
    [Required]
    public Guid DestinationId { get; set; }
}


