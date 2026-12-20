
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY backend/Sensor.Api/Sensor.Api.csproj backend/Sensor.Api/
RUN dotnet restore backend/Sensor.Api/Sensor.Api.csproj

COPY backend/Sensor.Api/ backend/Sensor.Api/
RUN dotnet publish backend/Sensor.Api/Sensor.Api.csproj \
    -c Release \
    -o /app/publish \
    /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "Sensor.Api.dll"]
