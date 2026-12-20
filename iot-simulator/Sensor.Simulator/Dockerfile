
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY iot-simulator/Sensor.Simulator/Sensor.Simulator.csproj iot-simulator/Sensor.Simulator/
RUN dotnet restore iot-simulator/Sensor.Simulator/Sensor.Simulator.csproj

COPY iot-simulator/Sensor.Simulator/ iot-simulator/Sensor.Simulator/
RUN dotnet publish iot-simulator/Sensor.Simulator/Sensor.Simulator.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/runtime:10.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "Sensor.Simulator.dll"]
