using Abp.AutoMapper;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Products.Dto;

[AutoMapTo(typeof(Product))]
public class CreateProductDto
{
    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [Required]
    [StringLength(64)]
    public string Category { get; set; }

    public bool IsFavorite { get; set; }
}
