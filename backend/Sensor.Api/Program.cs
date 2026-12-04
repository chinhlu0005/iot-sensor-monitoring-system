using Sensor.Api.Services;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

// ========================================
// 1. ĐĂNG KÝ CÁC DỊCH VỤ
// ========================================

builder.Services.AddControllers();

builder.Services.AddOpenApi();
builder.Services.AddSingleton<RabbitMqPublisher>();

// ========================================
// 2. CẤU HÌNH POSTGRESQL
// ========================================

// Đọc chuỗi kết nối từ User Secrets hoặc cấu hình môi trường
var connectionString =
    builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException(
        "Missing PostgreSQL connection string. " +
        "Please configure ConnectionStrings:Postgres.");

// Tạo NpgsqlDataSource và đăng ký vào DI Container
builder.Services.AddSingleton<NpgsqlDataSource>(_ =>
    new NpgsqlDataSourceBuilder(connectionString).Build());
builder.Services.AddSingleton<RabbitMqPublisher>();
// ========================================
// 3. KHỞI TẠO ỨNG DỤNG
// ========================================

var app = builder.Build();

// ========================================
// 4. CẤU HÌNH HTTP PIPELINE
// ========================================

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Chỉ chuyển hướng HTTPS khi đã cấu hình HTTPS.
// Trong giai đoạn phát triển, ứng dụng chạy HTTP localhost:5000.

// app.UseHttpsRedirection();

app.UseAuthorization();
app.MapControllers();

// ========================================
// 5. API KIỂM TRA POSTGRESQL
// ========================================

app.MapGet("/api/health/database",
    async (
        NpgsqlDataSource dataSource,
        ILogger<Program> logger,
        CancellationToken cancellationToken) =>
{
    try
    {
        // Mở kết nối PostgreSQL
        await using var connection =
            await dataSource.OpenConnectionAsync(
                cancellationToken);

        // Kiểm tra 3 bảng bắt buộc
        const string sql = """
            SELECT COUNT(*)
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name IN (
                  'sensors',
                  'sensor_readings',
                  'alerts'
              )
            """;

        await using var command =
            new NpgsqlCommand(sql, connection);

        var result = await command.ExecuteScalarAsync(
            cancellationToken);

        var tableCount = Convert.ToInt32(result);

        if (tableCount != 3)
        {
            logger.LogWarning(
                "Database is missing required tables. Found: {Count}",
                tableCount);

            return Results.Json(new
            {
                status = "unhealthy",
                reason = "Required tables are missing",
                tables = tableCount
            }, statusCode: 503);
        }

        logger.LogInformation(
            "PostgreSQL health check successful");

        return Results.Ok(new
        {
            status = "healthy",
            database = "iot_monitoring",
            tables = tableCount,
            message = "PostgreSQL connection successful"
        });
    }
    catch (OperationCanceledException)
        when (cancellationToken.IsCancellationRequested)
    {
        logger.LogInformation(
            "Database health check was cancelled");

        return Results.StatusCode(503);
    }
    catch (PostgresException ex)
    {
        logger.LogError(
            "PostgreSQL error. SQLSTATE: {SqlState}",
            ex.SqlState);

        return Results.Json(new
        {
            status = "unhealthy",
            reason = "PostgreSQL query failed",
            errorCode = ex.SqlState
        }, statusCode: 503);
    }
    catch (Exception ex)
    {
        logger.LogError(
            ex,
            "Failed to connect to PostgreSQL");

        return Results.Json(new
        {
            status = "unhealthy",
            reason = "Database connection failed"
        }, statusCode: 503);
    }
});

// ========================================
// 6. KHỞI CHẠY
// ========================================

app.Run();
