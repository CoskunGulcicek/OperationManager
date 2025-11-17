using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace OpsManager.Customers;

[Table("Customers")] // diagram name
public class Customer : AuditedEntity<Guid>
{
    public int? TenantId { get; set; }

    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [StringLength(128)]
    public string SurName { get; set; }

    // FK to Lists (Destination)
    public Guid? ListId { get; set; }
}
