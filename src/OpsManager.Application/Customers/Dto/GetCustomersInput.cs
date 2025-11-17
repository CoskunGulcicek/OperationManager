using Abp.Application.Services.Dto;
using System;

namespace OpsManager.Customers.Dto;

public class GetCustomersInput : PagedResultRequestDto
{
    public Guid? ListId { get; set; }
}
