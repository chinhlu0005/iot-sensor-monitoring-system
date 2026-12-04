
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Sensor.Api.DTOs;
using Sensor.Api.Services;

namespace Sensor.Api.Controllers;

[ApiController]
[Route("sensors/{sensorId:guid}/readings")]
public class SensorReadingsController : ControllerBase
{
    private readonly NpgsqlDataSource _dataSource;
    private readonly RabbitMqPublisher _publisher;
    private readonly ILogger<SensorReadingsController> _logger;

    public SensorReadingsController(
        NpgsqlDataSource dataSource,
        RabbitMqPublisher publisher,
        ILogger<SensorReadingsController> logger)
    {
        _dataSource = dataSource;
        _publisher = publisher;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> CreateReading(
        Guid sensorId,
        [FromBody] CreateSensorReadingRequest request,
        CancellationToken cancellationToken)
    {
        if (request.Value is null ||
            !double.IsFinite(request.Value.Value))
        {
            return BadRequest(new
            {
                message = "Gia tri do khong hop le"
            });
        }

        // Kiểm tra cảm biến có tồn tại trong database
        const string sql = """
            SELECT EXISTS(
                SELECT 1 FROM sensors WHERE id = @id
            )
            """;

        await using var command =
            _dataSource.CreateCommand(sql);

        command.Parameters.AddWithValue("id", sensorId);

        var exists = (bool)(await command.ExecuteScalarAsync(
            cancellationToken) ?? false);

        if (!exists)
        {
            return NotFound(new
            {
                message = "Khong tim thay cam bien"
            });
        }

        var readingId = Guid.NewGuid();
        var recordedAt =
            request.RecordedAt?.ToUniversalTime()
            ?? DateTimeOffset.UtcNow;

        var message = new
        {
            readingId,
            sensorId,
            value = request.Value.Value,
            recordedAt
        };

        string json = JsonSerializer.Serialize(message,
            new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase
            });

        try
        {
            await _publisher.PublishAsync(
                json, cancellationToken);
        }
        catch (OperationCanceledException)
            when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to publish reading to RabbitMQ");

            return StatusCode(503, new
            {
                message = "RabbitMQ tam thoi khong kha dung"
            });
        }

        // Đã gửi sang RabbitMQ, chưa lưu vào PostgreSQL
        return Accepted(new
        {
            message = "Da gui du lieu vao RabbitMQ",
            readingId,
            sensorId,
            value = request.Value.Value,
            recordedAt
        });
    }
}
