using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace OpsManager.Products;

[Table("Products")] // diagram name
public class Product : AuditedEntity<Guid>
{
    // Multi-tenancy
    public int? TenantId { get; set; }

    // Domain properties
    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [StringLength(64)]
    [Column("Type")]
    public string Category { get; set; }

    public bool IsFavorite { get; set; }
}
