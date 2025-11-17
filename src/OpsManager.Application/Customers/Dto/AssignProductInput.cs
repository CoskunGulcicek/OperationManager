using System;

namespace OpsManager.Customers.Dto;

public class AssignProductInput
{
    public Guid CustomerId { get; set; }
    public Guid ProductId { get; set; }
    public string ProductName { get; set; }
    public int Quantity { get; set; } = 1;
}
