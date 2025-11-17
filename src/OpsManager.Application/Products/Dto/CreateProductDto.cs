using Abp.AutoMapper;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Products.Dto;

[AutoMapTo(typeof(Product))]
public class CreateProductDto
{
    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [StringLength(128)]
    public string Type { get; set; }
}
