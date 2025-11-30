using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;
using System.ComponentModel.DataAnnotations;

namespace OpsManager.Products.Dto;

[AutoMapTo(typeof(Product))]
public class UpdateProductDto : IEntityDto<Guid>
{
    public Guid Id { get; set; }

    [Required]
    [StringLength(128)]
    public string Name { get; set; }

    [Required]
    [StringLength(64)]
    public string Category { get; set; }

    public bool IsFavorite { get; set; }
}
