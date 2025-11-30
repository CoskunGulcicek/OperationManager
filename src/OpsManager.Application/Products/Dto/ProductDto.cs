using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using System;

namespace OpsManager.Products.Dto;

[AutoMapFrom(typeof(Product))]
public class ProductDto : EntityDto<Guid>
{
    public string Name { get; set; }
    public string Category { get; set; }
    public bool IsFavorite { get; set; }
}
