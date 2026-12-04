
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Sensor.Api.DTOs;
using SensorModel = global::Sensor.Api.Models.Sensor;

namespace Sensor.Api.Controllers;

[ApiController]
[Route("sensors")]
public class SensorsController : ControllerBase
{
    private readonly NpgsqlDataSource _dataSource;

    public SensorsController(NpgsqlDataSource dataSource)
    {
        _dataSource = dataSource;
    }

    // ========================================
    // POST /sensors
    // Đăng ký cảm biến mới
    // ========================================

    [HttpPost]
    public async Task<IActionResult> CreateSensor(
        [FromBody] CreateSensorRequest request,
        CancellationToken cancellationToken)
    {
        // Kiểm tra thông tin bắt buộc
        if (string.IsNullOrWhiteSpace(request.Name) ||
            string.IsNullOrWhiteSpace(request.SensorType) ||
            string.IsNullOrWhiteSpace(request.Unit))
        {
            return BadRequest(new
            {
                message = "Thông tin cảm biến không được để trống"
            });
        }

        // Kiểm tra ngưỡng cảnh báo
        if (!double.IsFinite(request.MinThreshold) ||
            !double.IsFinite(request.MaxThreshold) ||
            request.MinThreshold >= request.MaxThreshold)
        {
            return BadRequest(new
            {
                message = "Ngưỡng dưới phải nhỏ hơn ngưỡng trên"
            });
        }

        // Tạo đối tượng cảm biến
        var sensor = new SensorModel
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            SensorType = request.SensorType.Trim(),
            Unit = request.Unit.Trim(),
            MinThreshold = request.MinThreshold,
            MaxThreshold = request.MaxThreshold,
            CreatedAt = DateTime.UtcNow
        };

        // Câu lệnh lưu dữ liệu PostgreSQL
        const string sql = """
            INSERT INTO sensors
                (id, name, sensor_type, unit,
                 min_threshold, max_threshold, created_at)
            VALUES
                (@id, @name, @type, @unit,
                 @min, @max, @created)
            """;

        await using var command =
            _dataSource.CreateCommand(sql);

        command.Parameters.AddWithValue("id", sensor.Id);
        command.Parameters.AddWithValue("name", sensor.Name);
        command.Parameters.AddWithValue("type", sensor.SensorType);
        command.Parameters.AddWithValue("unit", sensor.Unit);
        command.Parameters.AddWithValue("min", sensor.MinThreshold);
        command.Parameters.AddWithValue("max", sensor.MaxThreshold);
        command.Parameters.AddWithValue("created", sensor.CreatedAt);

        await command.ExecuteNonQueryAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetSensorById),
            new { id = sensor.Id },
            sensor);
    }

    // ========================================
    // GET /sensors
    // Lấy danh sách cảm biến
    // ========================================

    [HttpGet]
    public async Task<ActionResult<List<SensorModel>>> GetSensors(
        CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT id, name, sensor_type, unit,
                   min_threshold, max_threshold, created_at
            FROM sensors
            ORDER BY created_at DESC
            """;

        var sensors = new List<SensorModel>();

        await using var command =
            _dataSource.CreateCommand(sql);

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        while (await reader.ReadAsync(cancellationToken))
        {
            sensors.Add(MapSensor(reader));
        }

        return Ok(sensors);
    }

    // ========================================
    // GET /sensors/{id}
    // Xem thông tin chi tiết một cảm biến
    // ========================================

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<SensorModel>> GetSensorById(
        Guid id,
        CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT id, name, sensor_type, unit,
                   min_threshold, max_threshold, created_at
            FROM sensors
            WHERE id = @id
            """;

        await using var command =
            _dataSource.CreateCommand(sql);

        command.Parameters.AddWithValue("id", id);

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
        {
            return NotFound(new
            {
                message = "Không tìm thấy cảm biến"
            });
        }

        return Ok(MapSensor(reader));
    }

    // ========================================
    // Chuyển dữ liệu PostgreSQL thành SensorModel
    // ========================================

    private static SensorModel MapSensor(
        NpgsqlDataReader reader)
    {
        return new SensorModel
        {
            Id = reader.GetGuid(0),
            Name = reader.GetString(1),
            SensorType = reader.GetString(2),
            Unit = reader.GetString(3),
            MinThreshold = reader.GetDouble(4),
            MaxThreshold = reader.GetDouble(5),
            CreatedAt = reader.GetDateTime(6)
        };
    }
}
