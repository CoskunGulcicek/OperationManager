using Abp.AutoMapper;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Destinations.Dto;

[AutoMapTo(typeof(Destination))]
public class CreateDestinationDto
{
    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [StringLength(256)]
    public string Location { get; set; }

    [StringLength(2048)]
    public string Description { get; set; }

    public bool IsDefault { get; set; } // added
}
