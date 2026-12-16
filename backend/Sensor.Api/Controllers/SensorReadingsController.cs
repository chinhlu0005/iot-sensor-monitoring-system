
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

    // POST /sensors/{sensorId}/readings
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

        const string sensorSql = """
            SELECT EXISTS(
                SELECT 1 FROM sensors WHERE id = @id
            )
            """;

        await using var sensorCommand =
            _dataSource.CreateCommand(sensorSql);

        sensorCommand.Parameters.AddWithValue("id", sensorId);

        var exists = (bool)(
            await sensorCommand.ExecuteScalarAsync(cancellationToken)
            ?? false);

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

        string json = JsonSerializer.Serialize(message);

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
            _logger.LogError(
                ex,
                "Failed to publish reading to RabbitMQ");

            return StatusCode(503, new
            {
                message = "RabbitMQ tam thoi khong kha dung"
            });
        }

        // RabbitMQ da nhan yeu cau publish;
        // PostgreSQL se duoc xu ly boi Consumer.
        return Accepted(new
        {
            message = "Da gui du lieu vao RabbitMQ",
            readingId,
            sensorId,
            value = request.Value.Value,
            recordedAt
        });
    }

    // GET /sensors/{sensorId}/readings/latest
    [HttpGet("latest")]
    public async Task<IActionResult> GetLatestReading(
        Guid sensorId,
        CancellationToken cancellationToken)
    {
        const string sensorSql = """
            SELECT EXISTS(
                SELECT 1 FROM sensors WHERE id = @id
            )
            """;

        await using var sensorCommand =
            _dataSource.CreateCommand(sensorSql);

        sensorCommand.Parameters.AddWithValue("id", sensorId);

        bool sensorExists = (bool)(
            await sensorCommand.ExecuteScalarAsync(cancellationToken)
            ?? false);

        if (!sensorExists)
        {
            return NotFound(new
            {
                message = "Khong tim thay cam bien"
            });
        }

        const string sql = """
            SELECT id, sensor_id, value, recorded_at, is_alert
            FROM sensor_readings
            WHERE sensor_id = @sensorId
            ORDER BY recorded_at DESC, id DESC
            LIMIT 1
            """;

        await using var command = _dataSource.CreateCommand(sql);

        command.Parameters.AddWithValue("sensorId", sensorId);

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
        {
            return NotFound(new
            {
                message = "Cam bien chua co du lieu do"
            });
        }

        return Ok(new
        {
            readingId = reader.GetGuid(0),
            sensorId = reader.GetGuid(1),
            value = reader.GetDouble(2),
            recordedAt = reader.GetDateTime(3),
            isAlert = reader.GetBoolean(4)
        });
    }

    // GET /sensors/{sensorId}/readings?page=1&pageSize=20
    // Co the loc theo from va to.
    [HttpGet]
    public async Task<IActionResult> GetReadingHistory(
        Guid sensorId,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        if (page < 1 || pageSize < 1 || pageSize > 100)
        {
            return BadRequest(new
            {
                message = "page phai >= 1; pageSize phai tu 1 den 100"
            });
        }

        if (from.HasValue &&
            to.HasValue &&
            from.Value >= to.Value)
        {
            return BadRequest(new
            {
                message = "Thoi gian from phai nho hon to"
            });
        }

        const string sensorSql = """
            SELECT EXISTS(
                SELECT 1 FROM sensors WHERE id = @id
            )
            """;

        await using var sensorCommand =
            _dataSource.CreateCommand(sensorSql);

        sensorCommand.Parameters.AddWithValue("id", sensorId);

        bool sensorExists = (bool)(
            await sensorCommand.ExecuteScalarAsync(cancellationToken)
            ?? false);

        if (!sensorExists)
        {
            return NotFound(new
            {
                message = "Khong tim thay cam bien"
            });
        }

        await using var connection =
            await _dataSource.OpenConnectionAsync(cancellationToken);

        var conditions = new List<string>
        {
            "sensor_id = @sensorId"
        };

        await using var countCommand = connection.CreateCommand();

        countCommand.CommandText = """
            SELECT COUNT(*)
            FROM sensor_readings
            WHERE sensor_id = @sensorId
            """;

        countCommand.Parameters.AddWithValue("sensorId", sensorId);

        if (from.HasValue)
        {
            conditions.Add("recorded_at >= @from");

            countCommand.CommandText +=
                " AND recorded_at >= @from";

            countCommand.Parameters.AddWithValue(
                "from", from.Value.ToUniversalTime());
        }

        if (to.HasValue)
        {
            conditions.Add("recorded_at < @to");

            countCommand.CommandText +=
                " AND recorded_at < @to";

            countCommand.Parameters.AddWithValue(
                "to", to.Value.ToUniversalTime());
        }

        long totalItems = (long)(
            await countCommand.ExecuteScalarAsync(cancellationToken)
            ?? 0L);

        long calculatedOffset = ((long)page - 1) * pageSize;

        if (calculatedOffset > int.MaxValue)
        {
            return BadRequest(new
            {
                message = "Trang yeu cau vuot qua gioi han ho tro"
            });
        }

        int offset = (int)calculatedOffset;

        string whereClause = string.Join(" AND ", conditions);

        await using var command = connection.CreateCommand();

        command.CommandText = $"""
            SELECT id, sensor_id, value, recorded_at, is_alert
            FROM sensor_readings
            WHERE {whereClause}
            ORDER BY recorded_at DESC, id DESC
            LIMIT @limit OFFSET @offset
            """;

        command.Parameters.AddWithValue("sensorId", sensorId);

        if (from.HasValue)
        {
            command.Parameters.AddWithValue(
                "from", from.Value.ToUniversalTime());
        }

        if (to.HasValue)
        {
            command.Parameters.AddWithValue(
                "to", to.Value.ToUniversalTime());
        }

        command.Parameters.AddWithValue("limit", pageSize);
        command.Parameters.AddWithValue("offset", offset);

        var readings = new List<object>();

        await using (var reader =
            await command.ExecuteReaderAsync(cancellationToken))
        {
            while (await reader.ReadAsync(cancellationToken))
            {
                readings.Add(new
                {
                    readingId = reader.GetGuid(0),
                    sensorId = reader.GetGuid(1),
                    value = reader.GetDouble(2),
                    recordedAt = reader.GetDateTime(3),
                    isAlert = reader.GetBoolean(4)
                });
            }
        }

        return Ok(new
        {
            page,
            pageSize,
            totalItems,
            totalPages = (int)Math.Ceiling(
                totalItems / (double)pageSize),
            data = readings
        });
    }
}
