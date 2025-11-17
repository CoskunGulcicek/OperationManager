FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /src
COPY ["src/OpsManager.Web.Host/OpsManager.Web.Host.csproj", "src/OpsManager.Web.Host/"]
COPY ["src/OpsManager.Web.Core/OpsManager.Web.Core.csproj", "src/OpsManager.Web.Core/"]
COPY ["src/OpsManager.Application/OpsManager.Application.csproj", "src/OpsManager.Application/"]
COPY ["src/OpsManager.Core/OpsManager.Core.csproj", "src/OpsManager.Core/"]
COPY ["src/OpsManager.EntityFrameworkCore/OpsManager.EntityFrameworkCore.csproj", "src/OpsManager.EntityFrameworkCore/"]
WORKDIR "/src/src/OpsManager.Web.Host"
RUN dotnet restore 

WORKDIR /src
COPY ["src/OpsManager.Web.Host", "src/OpsManager.Web.Host"]
COPY ["src/OpsManager.Web.Core", "src/OpsManager.Web.Core"]
COPY ["src/OpsManager.Application", "src/OpsManager.Application"]
COPY ["src/OpsManager.Core", "src/OpsManager.Core"]
COPY ["src/OpsManager.EntityFrameworkCore", "src/OpsManager.EntityFrameworkCore"]
WORKDIR "/src/src/OpsManager.Web.Host"
RUN dotnet publish -c Release -o /publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0
EXPOSE 80
WORKDIR /app
COPY --from=build /publish .
ENTRYPOINT ["dotnet", "OpsManager.Web.Host.dll"]
