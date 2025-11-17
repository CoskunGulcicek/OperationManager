using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OpsManager.Migrations
{
    /// <inheritdoc />
    public partial class RemoveUnusedProductColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Remove unused columns from Products table if they exist
            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'SKU') IS NOT NULL
                    ALTER TABLE [dbo].[Products] DROP COLUMN [SKU];
            ");

            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'Description') IS NOT NULL
                    ALTER TABLE [dbo].[Products] DROP COLUMN [Description];
            ");

            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'Price') IS NOT NULL
                    ALTER TABLE [dbo].[Products] DROP COLUMN [Price];
            ");

            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'StockQuantity') IS NOT NULL
                    ALTER TABLE [dbo].[Products] DROP COLUMN [StockQuantity];
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Recreate the columns if migration is rolled back
            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'SKU') IS NULL
                    ALTER TABLE [dbo].[Products] ADD [SKU] nvarchar(64) NULL;
            ");

            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'Description') IS NULL
                    ALTER TABLE [dbo].[Products] ADD [Description] nvarchar(2048) NULL;
            ");

            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'Price') IS NULL
                    ALTER TABLE [dbo].[Products] ADD [Price] decimal(18,2) NULL;
            ");

            migrationBuilder.Sql(@"
                IF COL_LENGTH('dbo.Products', 'StockQuantity') IS NULL
                    ALTER TABLE [dbo].[Products] ADD [StockQuantity] int NULL;
            ");
        }
    }
}
