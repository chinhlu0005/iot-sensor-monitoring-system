
using Monitor.Worker.Models;
using Npgsql;

namespace Monitor.Worker.Services;

public sealed class ReadingRepository
{
    private readonly NpgsqlDataSource _dataSource;
    private readonly ILogger<ReadingRepository> _logger;

    public ReadingRepository(
        NpgsqlDataSource dataSource,
        ILogger<ReadingRepository> logger)
    {
        _dataSource = dataSource;
        _logger = logger;
    }

    public async Task SaveAsync(
        SensorReadingMessage reading,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await _dataSource.OpenConnectionAsync(
                cancellationToken);

        await using var transaction =
            await connection.BeginTransactionAsync(
                cancellationToken);

        const string sensorSql = """
            SELECT name, unit, min_threshold, max_threshold
            FROM sensors
            WHERE id = @id
            """;

        string sensorName;
        string unit;
        double minThreshold;
        double maxThreshold;

        await using (var command = new NpgsqlCommand(
            sensorSql, connection, transaction))
        {
            command.Parameters.AddWithValue(
                "id", reading.SensorId);

            await using var reader =
                await command.ExecuteReaderAsync(
                    cancellationToken);

            if (!await reader.ReadAsync(cancellationToken))
            {
                throw new InvalidDataException(
                    $"Sensor not found: {reading.SensorId}");
            }

            sensorName = reader.GetString(0);
            unit = reader.GetString(1);
            minThreshold = reader.GetDouble(2);
            maxThreshold = reader.GetDouble(3);
        }

        bool isAlert =
            reading.Value < minThreshold ||
            reading.Value > maxThreshold;

        const string readingSql = """
            INSERT INTO sensor_readings
            (
                id,
                sensor_id,
                value,
                recorded_at,
                is_alert
            )
            VALUES
            (
                @id,
                @sensor_id,
                @value,
                @recorded_at,
                @is_alert
            )
            ON CONFLICT (id) DO NOTHING
            """;

        await using (var command = new NpgsqlCommand(
            readingSql, connection, transaction))
        {
            command.Parameters.AddWithValue(
                "id", reading.ReadingId);

            command.Parameters.AddWithValue(
                "sensor_id", reading.SensorId);

            command.Parameters.AddWithValue(
                "value", reading.Value);

            command.Parameters.AddWithValue(
                "recorded_at",
                reading.RecordedAt.ToUniversalTime());

            command.Parameters.AddWithValue(
                "is_alert", isAlert);

            int affectedRows =
                await command.ExecuteNonQueryAsync(
                    cancellationToken);

            if (affectedRows == 0)
            {
                await transaction.CommitAsync(
                    cancellationToken);

                _logger.LogInformation(
                    "Duplicate reading skipped: {ReadingId}",
                    reading.ReadingId);

                return;
            }
        }

        string? alertMessage = null;

        if (isAlert)
        {
            alertMessage =
                $"{sensorName}: {reading.Value} {unit} " +
                $"outside threshold " +
                $"[{minThreshold}, {maxThreshold}]";

            const string alertSql = """
                INSERT INTO alerts
                (
                    id,
                    sensor_id,
                    reading_id,
                    message
                )
                VALUES
                (
                    @id,
                    @sensor_id,
                    @reading_id,
                    @message
                )
                """;

            await using var command = new NpgsqlCommand(
                alertSql, connection, transaction);

            command.Parameters.AddWithValue(
                "id", Guid.NewGuid());

            command.Parameters.AddWithValue(
                "sensor_id", reading.SensorId);

            command.Parameters.AddWithValue(
                "reading_id", reading.ReadingId);

            command.Parameters.AddWithValue(
                "message", alertMessage);

            await command.ExecuteNonQueryAsync(
                cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);

        _logger.LogInformation(
            "Saved reading {ReadingId}: " +
            "{SensorName} = {Value} {Unit}",
            reading.ReadingId,
            sensorName,
            reading.Value,
            unit);

        if (isAlert)
        {
            _logger.LogWarning(
                "ALERT: {Message}", alertMessage);
        }
    }
}
