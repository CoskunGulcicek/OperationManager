using Microsoft.EntityFrameworkCore.Migrations;
using System;

#nullable disable

namespace OpsManager.Migrations
{
    public partial class init3 : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Products (idempotent)
            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Products]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Products](
        [Id] uniqueidentifier NOT NULL,
        [TenantId] int NOT NULL,
        [Name] nvarchar(128) NOT NULL,
        [Type] nvarchar(128) NULL,
        [CreationTime] datetime2 NOT NULL,
        [CreatorUserId] bigint NULL,
        [LastModificationTime] datetime2 NULL,
        [LastModifierUserId] bigint NULL,
        CONSTRAINT [PK_Products] PRIMARY KEY ([Id])
    );
END
");
            migrationBuilder.Sql(@"IF COL_LENGTH('dbo.Products','Type') IS NULL ALTER TABLE [dbo].[Products] ADD [Type] nvarchar(128) NULL;");
            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name='IX_Products_TenantId' AND object_id=OBJECT_ID('[dbo].[Products]')) CREATE INDEX [IX_Products_TenantId] ON [dbo].[Products]([TenantId]);");

            // Lists (Destinations) - rename Destinations -> Lists if needed, else create Lists
            migrationBuilder.Sql(@"
IF OBJECT_ID('dbo.Lists','U') IS NULL
BEGIN
    IF OBJECT_ID('dbo.Destinations','U') IS NOT NULL
        EXEC sp_rename 'dbo.Destinations', 'Lists';
    ELSE
        CREATE TABLE [dbo].[Lists](
            [Id] uniqueidentifier NOT NULL,
            [TenantId] int NOT NULL,
            [Name] nvarchar(128) NOT NULL,
            [Location] nvarchar(256) NULL,
            [Description] nvarchar(2048) NULL,
            [IsDefault] bit NOT NULL DEFAULT(0),
            [CreationTime] datetime2 NOT NULL,
            [CreatorUserId] bigint NULL,
            [LastModificationTime] datetime2 NULL,
            [LastModifierUserId] bigint NULL,
            CONSTRAINT [PK_Lists] PRIMARY KEY ([Id])
        );
END
");
            migrationBuilder.Sql(@"IF COL_LENGTH('dbo.Lists','IsDefault') IS NULL ALTER TABLE [dbo].[Lists] ADD [IsDefault] bit NOT NULL CONSTRAINT DF_Lists_IsDefault DEFAULT(0);");
            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name='IX_Lists_TenantId' AND object_id=OBJECT_ID('[dbo].[Lists]')) CREATE INDEX [IX_Lists_TenantId] ON [dbo].[Lists]([TenantId]);");

            // Customers - create if missing, else ensure required columns
            migrationBuilder.Sql(@"
IF OBJECT_ID('dbo.Customers','U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Customers](
        [Id] uniqueidentifier NOT NULL,
        [TenantId] int NOT NULL,
        [Name] nvarchar(128) NOT NULL,
        [SurName] nvarchar(128) NULL,
        [ListId] uniqueidentifier NULL,
        [CreationTime] datetime2 NOT NULL,
        [CreatorUserId] bigint NULL,
        [LastModificationTime] datetime2 NULL,
        [LastModifierUserId] bigint NULL,
        CONSTRAINT [PK_Customers] PRIMARY KEY ([Id])
    );
END
");
            migrationBuilder.Sql(@"IF COL_LENGTH('dbo.Customers','SurName') IS NULL ALTER TABLE [dbo].[Customers] ADD [SurName] nvarchar(128) NULL;");
            migrationBuilder.Sql(@"IF COL_LENGTH('dbo.Customers','ListId') IS NULL ALTER TABLE [dbo].[Customers] ADD [ListId] uniqueidentifier NULL;");
            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name='IX_Customers_TenantId' AND object_id=OBJECT_ID('[dbo].[Customers]')) CREATE INDEX [IX_Customers_TenantId] ON [dbo].[Customers]([TenantId]);");
            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name='IX_Customers_ListId' AND object_id=OBJECT_ID('[dbo].[Customers]')) CREATE INDEX [IX_Customers_ListId] ON [dbo].[Customers]([ListId]);");

            // CustomerProducts - create if missing, else ensure columns/index
            migrationBuilder.Sql(@"
IF OBJECT_ID('dbo.CustomerProducts','U') IS NULL
BEGIN
    CREATE TABLE [dbo].[CustomerProducts](
        [Id] uniqueidentifier NOT NULL,
        [TenantId] int NOT NULL,
        [CustomerId] uniqueidentifier NOT NULL,
        [ProductId] uniqueidentifier NOT NULL,
        [ProductName] nvarchar(256) NULL,
        [Quantity] int NOT NULL,
        [CreationTime] datetime2 NOT NULL,
        [CreatorUserId] bigint NULL,
        [LastModificationTime] datetime2 NULL,
        [LastModifierUserId] bigint NULL,
        CONSTRAINT [PK_CustomerProducts] PRIMARY KEY ([Id])
    );
END
");
            migrationBuilder.Sql(@"IF COL_LENGTH('dbo.CustomerProducts','ProductName') IS NULL ALTER TABLE [dbo].[CustomerProducts] ADD [ProductName] nvarchar(256) NULL;");
            migrationBuilder.Sql(@"IF COL_LENGTH('dbo.CustomerProducts','Quantity') IS NULL ALTER TABLE [dbo].[CustomerProducts] ADD [Quantity] int NOT NULL CONSTRAINT DF_CustomerProducts_Quantity DEFAULT(1);");
            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name='IX_CustomerProducts_TenantId' AND object_id=OBJECT_ID('[dbo].[CustomerProducts]')) CREATE INDEX [IX_CustomerProducts_TenantId] ON [dbo].[CustomerProducts]([TenantId]);");
            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT name FROM sys.indexes WHERE name='IX_CustomerProducts_CustomerId_ProductId' AND object_id=OBJECT_ID('[dbo].[CustomerProducts]')) CREATE UNIQUE INDEX [IX_CustomerProducts_CustomerId_ProductId] ON [dbo].[CustomerProducts]([CustomerId],[ProductId]);");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Guarded drops
            migrationBuilder.Sql(@"IF OBJECT_ID('dbo.CustomerProducts','U') IS NOT NULL DROP TABLE [dbo].[CustomerProducts];");
            migrationBuilder.Sql(@"IF OBJECT_ID('dbo.Customers','U') IS NOT NULL DROP TABLE [dbo].[Customers];");
            migrationBuilder.Sql(@"IF OBJECT_ID('dbo.Lists','U') IS NOT NULL DROP TABLE [dbo].[Lists];");
            migrationBuilder.Sql(@"IF OBJECT_ID('dbo.Products','U') IS NOT NULL DROP TABLE [dbo].[Products];");
        }
    }
}
