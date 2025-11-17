FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

RUN dotnet tool install -g Microsoft.Web.LibraryManager.Cli
RUN ln -s ~/.dotnet/tools/libman /usr/local/bin/libman

WORKDIR /src
COPY ["src/OpsManager.Web.Mvc/OpsManager.Web.Mvc.csproj", "src/OpsManager.Web.Mvc/"]
COPY ["src/OpsManager.Web.Core/OpsManager.Web.Core.csproj", "src/OpsManager.Web.Core/"]
COPY ["src/OpsManager.Application/OpsManager.Application.csproj", "src/OpsManager.Application/"]
COPY ["src/OpsManager.Core/OpsManager.Core.csproj", "src/OpsManager.Core/"]
COPY ["src/OpsManager.EntityFrameworkCore/OpsManager.EntityFrameworkCore.csproj", "src/OpsManager.EntityFrameworkCore/"]
WORKDIR "/src/src/OpsManager.Web.Mvc"
RUN dotnet restore 

WORKDIR /src
COPY ["src/OpsManager.Web.Mvc", "src/OpsManager.Web.Mvc"]
COPY ["src/OpsManager.Web.Core", "src/OpsManager.Web.Core"]
COPY ["src/OpsManager.Application", "src/OpsManager.Application"]
COPY ["src/OpsManager.Core", "src/OpsManager.Core"]
COPY ["src/OpsManager.EntityFrameworkCore", "src/OpsManager.EntityFrameworkCore"]
WORKDIR "/src/src/OpsManager.Web.Mvc"
RUN libman restore
RUN dotnet publish -c Release -o /publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0
EXPOSE 80
WORKDIR /app
COPY --from=build /publish .
ENTRYPOINT ["dotnet", "OpsManager.Web.Mvc.dll"]
