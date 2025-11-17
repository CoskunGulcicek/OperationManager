using Microsoft.EntityFrameworkCore;
using System.Data.Common;

namespace OpsManager.EntityFrameworkCore;

public static class OpsManagerDbContextConfigurer
{
    public static void Configure(DbContextOptionsBuilder<OpsManagerDbContext> builder, string connectionString)
    {
        builder.UseSqlServer(connectionString);
    }

    public static void Configure(DbContextOptionsBuilder<OpsManagerDbContext> builder, DbConnection connection)
    {
        builder.UseSqlServer(connection);
    }
}
