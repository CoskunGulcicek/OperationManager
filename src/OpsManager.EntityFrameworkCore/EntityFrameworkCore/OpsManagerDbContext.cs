using Abp.Zero.EntityFrameworkCore;
using OpsManager.Authorization.Roles;
using OpsManager.Authorization.Users;
using OpsManager.MultiTenancy;
using Microsoft.EntityFrameworkCore;
using OpsManager.Products;
using OpsManager.Destinations; // added
using OpsManager.Customers; // added

namespace OpsManager.EntityFrameworkCore;

public class OpsManagerDbContext : AbpZeroDbContext<Tenant, Role, User, OpsManagerDbContext>
{
    /* Define a DbSet for each entity of the application */

    public DbSet<Product> Products { get; set; }
    public DbSet<Destination> Destinations { get; set; } // added
    public DbSet<Customer> Customers { get; set; } // added
    public DbSet<CustomerProduct> CustomerProducts { get; set; } // added
    public DbSet<CustomerDestination> CustomerDestinations { get; set; } // added

    public OpsManagerDbContext(DbContextOptions<OpsManagerDbContext> options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<CustomerProduct>()
            .HasIndex(x => new { x.CustomerId, x.ProductId })
            .IsUnique();
            
        modelBuilder.Entity<CustomerDestination>()
            .HasIndex(x => new { x.CustomerId, x.DestinationId })
            .IsUnique();
    }
}
