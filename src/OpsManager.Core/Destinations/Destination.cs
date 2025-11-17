using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace OpsManager.Destinations;

[Table("Lists")] // map to Lists table
public class Destination : AuditedEntity<Guid>
{
    public int? TenantId { get; set; }

    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [StringLength(256)]
    public string Location { get; set; }

    [StringLength(2048)]
    public string Description { get; set; }

    public bool IsDefault { get; set; } // corresponds to [Default]
}
