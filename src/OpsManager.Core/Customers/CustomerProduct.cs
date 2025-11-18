using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace OpsManager.Customers;

[Table("CustomerProducts")] // diagram name
public class CustomerProduct : AuditedEntity<Guid>
{
    public int? TenantId { get; set; }

    public Guid CustomerId { get; set; }
    public Guid ProductId { get; set; }

    [StringLength(256)]
    public string ProductName { get; set; }

    public int Quantity { get; set; }

    [StringLength(50)]
    public string Unit { get; set; } // kg/adet/kasa
}
