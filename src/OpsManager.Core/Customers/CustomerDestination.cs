using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace OpsManager.Customers;

[Table("CustomerDestinations")]
public class CustomerDestination : AuditedEntity<Guid>
{
    public int? TenantId { get; set; }
    
    [Required]
    public Guid CustomerId { get; set; }
    
    [Required]
    public Guid DestinationId { get; set; }
}


