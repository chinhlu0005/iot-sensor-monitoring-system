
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

    // GET /alerts?page=1&pageSize=10
    // GET /alerts?sensorId={guid}
    // GET /alerts?isResolved=false
    // GET /alerts?from=2026-12-15T00:00:00Z&to=2026-12-17T00:00:00Z

    [HttpGet]
    public async Task<IActionResult> GetAlerts(
        [FromQuery] Guid? sensorId,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to,
        [FromQuery] bool? isResolved,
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

        if (isResolved.HasValue)
        {
            conditions.Add("a.is_resolved = @isResolved");
            parameters.Add(new NpgsqlParameter(
                "isResolved", isResolved.Value));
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

        // Đếm tổng số cảnh báo theo bộ lọc.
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

        long totalItems = Convert.ToInt64(
            await countCommand.ExecuteScalarAsync(
                cancellationToken) ?? 0L);

        // Thống kê cảnh báo đã xử lý và chưa xử lý.
        // Áp dụng bộ lọc cảm biến/thời gian nhưng không
        // giới hạn thống kê theo isResolved.
        var summaryConditions = conditions
            .Where(condition =>
                condition != "a.is_resolved = @isResolved")
            .ToList();

        string summaryWhere = summaryConditions.Count > 0
            ? "WHERE " + string.Join(" AND ", summaryConditions)
            : string.Empty;

        await using var summaryCommand =
            connection.CreateCommand();

        summaryCommand.CommandText = $"""
            SELECT
                COUNT(*) FILTER (
                    WHERE a.is_resolved = FALSE
                ) AS unresolved_count,
                COUNT(*) FILTER (
                    WHERE a.is_resolved = TRUE
                ) AS resolved_count
            {baseSql}
            {summaryWhere}
            """;

        foreach (var parameter in parameters)
        {
            if (parameter.ParameterName == "isResolved")
                continue;

            summaryCommand.Parameters.Add(
                new NpgsqlParameter(
                    parameter.ParameterName,
                    parameter.Value));
        }

        long unresolvedCount;
        long resolvedCount;

        await using (var reader =
            await summaryCommand.ExecuteReaderAsync(
                cancellationToken))
        {
            await reader.ReadAsync(cancellationToken);

            unresolvedCount = reader.GetInt64(0);
            resolvedCount = reader.GetInt64(1);
        }

        // Lấy danh sách cảnh báo theo trang.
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
                r.recorded_at,
                a.is_resolved,
                a.resolved_at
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
                    recordedAt = reader.GetDateTime(4),
                    isResolved = reader.GetBoolean(5),
                    resolvedAt = reader.IsDBNull(6)
                        ? (DateTime?)null
                        : reader.GetDateTime(6)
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
            unresolvedCount,
            resolvedCount,
            data = alerts
        });
    }

    // PATCH /alerts/{id}/resolve
    // Đánh dấu cảnh báo đã xử lý.

    [HttpPatch("{id:guid}/resolve")]
    public async Task<IActionResult> ResolveAlert(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await _dataSource.OpenConnectionAsync(
                cancellationToken);

        const string sql = """
            UPDATE alerts
            SET
                is_resolved = TRUE,
                resolved_at = COALESCE(
                    resolved_at,
                    CURRENT_TIMESTAMP
                )
            WHERE id = @id
            RETURNING id, is_resolved, resolved_at
            """;

        await using var command =
            new NpgsqlCommand(sql, connection);

        command.Parameters.AddWithValue("id", id);

        await using var reader =
            await command.ExecuteReaderAsync(
                cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
        {
            return NotFound(new
            {
                message = "Không tìm thấy cảnh báo.",
                alertId = id
            });
        }

        return Ok(new
        {
            message = "Đã đánh dấu cảnh báo đã xử lý.",
            alertId = reader.GetGuid(0),
            isResolved = reader.GetBoolean(1),
            resolvedAt = reader.GetDateTime(2)
        });
    }
}
