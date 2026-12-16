
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace Sensor.Api.Controllers;

[ApiController]
[Route("alerts")]
public class AlertsController : ControllerBase
{
    private readonly NpgsqlDataSource _dataSource;

    public AlertsController(NpgsqlDataSource dataSource)
    {
        _dataSource = dataSource;
    }

    // GET /alerts
    // GET /alerts?sensorId={guid}
    // GET /alerts?page=1&pageSize=20
    // GET /alerts?from=2026-12-15T00:00:00Z&to=2026-12-17T00:00:00Z

    [HttpGet]
    public async Task<IActionResult> GetAlerts(
        [FromQuery] Guid? sensorId,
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
                message = "page phải >= 1; pageSize phải từ 1 đến 100"
            });
        }

        if (from.HasValue && to.HasValue &&
            from.Value >= to.Value)
        {
            return BadRequest(new
            {
                message = "Thời gian from phải nhỏ hơn to"
            });
        }

        var conditions = new List<string>();
        var parameters = new List<NpgsqlParameter>();

        if (sensorId.HasValue)
        {
            conditions.Add("a.sensor_id = @sensorId");
            parameters.Add(new NpgsqlParameter(
                "sensorId", sensorId.Value));
        }

        if (from.HasValue)
        {
            conditions.Add("r.recorded_at >= @from");
            parameters.Add(new NpgsqlParameter(
                "from", from.Value.ToUniversalTime()));
        }

        if (to.HasValue)
        {
            conditions.Add("r.recorded_at < @to");
            parameters.Add(new NpgsqlParameter(
                "to", to.Value.ToUniversalTime()));
        }

        string whereClause = conditions.Count > 0
            ? "WHERE " + string.Join(" AND ", conditions)
            : string.Empty;

        await using var connection =
            await _dataSource.OpenConnectionAsync(
                cancellationToken);

        const string baseSql = """
            FROM alerts a
            INNER JOIN sensor_readings r
                ON r.id = a.reading_id
            """;

        await using var countCommand =
            connection.CreateCommand();

        countCommand.CommandText = $"""
            SELECT COUNT(*)
            {baseSql}
            {whereClause}
            """;

        foreach (var parameter in parameters)
        {
            countCommand.Parameters.Add(
                new NpgsqlParameter(
                    parameter.ParameterName,
                    parameter.Value));
        }

        long totalItems = (long)(
            await countCommand.ExecuteScalarAsync(
                cancellationToken) ?? 0L);

        int offset = (int)Math.Min(
            ((long)page - 1) * pageSize,
            int.MaxValue);

        await using var command =
            connection.CreateCommand();

        command.CommandText = $"""
            SELECT
                a.id,
                a.sensor_id,
                a.reading_id,
                a.message,
                r.recorded_at
            {baseSql}
            {whereClause}
            ORDER BY r.recorded_at DESC, a.id DESC
            LIMIT @limit OFFSET @offset
            """;

        foreach (var parameter in parameters)
        {
            command.Parameters.Add(
                new NpgsqlParameter(
                    parameter.ParameterName,
                    parameter.Value));
        }

        command.Parameters.AddWithValue("limit", pageSize);
        command.Parameters.AddWithValue("offset", offset);

        var alerts = new List<object>();

        await using (var reader =
            await command.ExecuteReaderAsync(
                cancellationToken))
        {
            while (await reader.ReadAsync(cancellationToken))
            {
                alerts.Add(new
                {
                    alertId = reader.GetGuid(0),
                    sensorId = reader.GetGuid(1),
                    readingId = reader.GetGuid(2),
                    message = reader.GetString(3),
                    recordedAt = reader.GetDateTime(4)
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
            data = alerts
        });
    }
}
