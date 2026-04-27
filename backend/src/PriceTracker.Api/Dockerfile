FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/PriceTracker.Api/PriceTracker.Api.csproj", "src/PriceTracker.Api/"]
COPY ["src/PriceTracker.Application/PriceTracker.Application.csproj", "src/PriceTracker.Application/"]
COPY ["src/PriceTracker.Infrastructure/PriceTracker.Infrastructure.csproj", "src/PriceTracker.Infrastructure/"]
COPY ["src/PriceTracker.Domain/PriceTracker.Domain.csproj", "src/PriceTracker.Domain/"]

RUN dotnet restore "src/PriceTracker.Api/PriceTracker.Api.csproj"

COPY . .

RUN dotnet publish "src/PriceTracker.Api/PriceTracker.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

EXPOSE 8080

ENTRYPOINT ["dotnet", "PriceTracker.Api.dll"]