FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/PriceTracker.Worker/PriceTracker.Worker.csproj", "src/PriceTracker.Worker/"]
COPY ["src/PriceTracker.Application/PriceTracker.Application.csproj", "src/PriceTracker.Application/"]
COPY ["src/PriceTracker.Infrastructure/PriceTracker.Infrastructure.csproj", "src/PriceTracker.Infrastructure/"]
COPY ["src/PriceTracker.Domain/PriceTracker.Domain.csproj", "src/PriceTracker.Domain/"]

RUN dotnet restore "src/PriceTracker.Worker/PriceTracker.Worker.csproj"

COPY . .

RUN dotnet publish "src/PriceTracker.Worker/PriceTracker.Worker.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/runtime:10.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "PriceTracker.Worker.dll"]