
using System.Net.Http.Json;

var apiUrl = Environment.GetEnvironmentVariable("API_BASE_URL")
    ?? "http://localhost:5228";
const int intervalSeconds = 5;

// Danh sách cảm biến cần giả lập
var definitions = new List<SensorDefinition>
{
    new(
        "IoT Demo - Nhiet do",
        "temperature", "C",
        18, 35, 20, 40),

    new(
        "IoT Demo - Do am",
        "humidity", "%",
        40, 75, 30, 90),

    new(
        "IoT Demo - CO2",
        "co2", "ppm",
        400, 1000, 400, 1800)
};

using var httpClient = new HttpClient
{
    BaseAddress = new Uri(apiUrl),
    Timeout = TimeSpan.FromSeconds(10)
};

using var cts = new CancellationTokenSource();

Console.CancelKeyPress += (_, e) =>
{
    e.Cancel = true;
    cts.Cancel();
};

Console.WriteLine("=====================================");
Console.WriteLine(" IoT MULTI SENSOR SIMULATOR - C#");
Console.WriteLine("=====================================");
Console.WriteLine($"API: {apiUrl}");
Console.WriteLine($"Sensors: {definitions.Count}");
Console.WriteLine($"Interval: {intervalSeconds} seconds");
Console.WriteLine("Press Ctrl+C to stop.");
Console.WriteLine();

// Danh sách cảm biến đã đăng ký
var registeredSensors =
    new List<(SensorDefinition Definition, Guid Id)>();

try
{
    // 1. Lấy danh sách cảm biến từ Sensor API
    var existingSensors =
        await httpClient.GetFromJsonAsync<List<SensorInfo>>(
            "/sensors",
            cts.Token)
        ?? new List<SensorInfo>();

    // 2. Đăng ký hoặc sử dụng lại cảm biến
    foreach (var sensor in definitions)
    {
        var existing = existingSensors.FirstOrDefault(
            s => string.Equals(
                s.Name,
                sensor.Name,
                StringComparison.OrdinalIgnoreCase));

        Guid id;

        if (existing != null)
        {
            id = existing.Id;
            Console.WriteLine(
                $"[EXISTING] {sensor.Name} | ID: {id}");
        }
        else
        {
            var request = new
            {
                name = sensor.Name,
                sensorType = sensor.Type,
                unit = sensor.Unit,
                minThreshold = sensor.MinThreshold,
                maxThreshold = sensor.MaxThreshold
            };

            using var response =
                await httpClient.PostAsJsonAsync(
                    "/sensors",
                    request,
                    cts.Token);

            response.EnsureSuccessStatusCode();

            var created =
                await response.Content
                    .ReadFromJsonAsync<SensorInfo>(
                        cancellationToken: cts.Token)
                ?? throw new InvalidOperationException(
                    "Khong doc duoc thong tin cam bien");

            id = created.Id;

            Console.WriteLine(
                $"[REGISTERED] {sensor.Name} | ID: {id}");
        }

        registeredSensors.Add((sensor, id));
    }

    Console.WriteLine();
    Console.WriteLine("Bat dau gui du lieu...");
    Console.WriteLine();

    // 3. Gửi dữ liệu đo liên tục
    while (!cts.Token.IsCancellationRequested)
    {
        foreach (var (sensor, id) in registeredSensors)
        {
            double value = Math.Round(
                sensor.DataMin +
                Random.Shared.NextDouble() *
                (sensor.DataMax - sensor.DataMin),
                2);

            var reading = new
            {
                value,
                recordedAt = DateTimeOffset.UtcNow
            };

            try
            {
                using var response =
                    await httpClient.PostAsJsonAsync(
                        $"/sensors/{id}/readings",
                        reading,
                        cts.Token);

                if (response.StatusCode ==
                    System.Net.HttpStatusCode.Accepted)
                {
                    string status =
                        value < sensor.MinThreshold ||
                        value > sensor.MaxThreshold
                        ? "VUOT NGUONG"
                        : "BINH THUONG";

                    Console.WriteLine(
                        $"[OK] {sensor.Name} | " +
                        $"{value:F2} {sensor.Unit} | " +
                        $"{status} | HTTP 202");
                }
                else
                {
                    Console.WriteLine(
                        $"[ERROR] {sensor.Name} | " +
                        $"HTTP {(int)response.StatusCode}");
                }
            }
            catch (OperationCanceledException)
                when (cts.Token.IsCancellationRequested)
            {
                throw;
            }
            catch (Exception ex)
            {
                Console.WriteLine(
                    $"[ERROR] {sensor.Name}: {ex.Message}");
            }
        }

        Console.WriteLine("------------------------------");

        await Task.Delay(
            TimeSpan.FromSeconds(intervalSeconds),
            cts.Token);
    }
}
catch (OperationCanceledException)
    when (cts.Token.IsCancellationRequested)
{
    // Dừng theo yêu cầu
}
catch (Exception ex)
{
    Console.WriteLine(
        $"[FATAL ERROR] {ex.Message}");
}

Console.WriteLine("Simulator stopped.");

// Các kiểu dữ liệu hỗ trợ Simulator
public record SensorInfo(Guid Id, string Name);

public record SensorDefinition(
    string Name,
    string Type,
    string Unit,
    double MinThreshold,
    double MaxThreshold,
    double DataMin,
    double DataMax);
