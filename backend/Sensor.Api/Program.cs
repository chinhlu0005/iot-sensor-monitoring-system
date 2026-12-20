
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Sensor.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// ========================================
// 1. CAU HINH CORS CHO FRONTEND REACT
// ========================================
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173", // Frontend chay bang Vite
                "http://localhost:3001"  // Frontend chay bang Docker
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// ========================================
// 2. DANG KY CAC DICH VU
// ========================================
builder.Services.AddControllers();

// Dang ky OpenAPI
builder.Services.AddOpenApi();

// Dang ky RabbitMQ Publisher
builder.Services.AddSingleton<RabbitMqPublisher>();

// ========================================
// 3. CAU HINH POSTGRESQL
// ========================================
var connectionString =
    builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException(
        "Missing PostgreSQL connection string. " +
        "Please configure ConnectionStrings:Postgres."
    );

// Tao va dang ky NpgsqlDataSource
builder.Services.AddSingleton<NpgsqlDataSource>(_ =>
    new NpgsqlDataSourceBuilder(connectionString).Build()
);

// ========================================
// 4. KHOI TAO UNG DUNG
// ========================================
var app = builder.Build();

// ========================================
// 5. CAU HINH HTTP PIPELINE
// ========================================
if (app.Environment.IsDevelopment())
{
    // GET /openapi/v1.json
    app.MapOpenApi();
}

// Trong giai doan phat trien, chua bat HTTPS
// app.UseHttpsRedirection();

// Kich hoat CORS truoc Authorization va cac endpoint
app.UseCors("FrontendPolicy");

app.UseAuthorization();

// Map cac API trong Controllers
app.MapControllers();

// ========================================
// 6. API KIEM TRA KET NOI POSTGRESQL
// ========================================
app.MapGet(
    "/api/health/database",
    async (
        NpgsqlDataSource dataSource,
        ILogger<Program> logger,
        CancellationToken cancellationToken) =>
    {
        try
        {
            // Mo ket noi PostgreSQL
            await using var connection =
                await dataSource.OpenConnectionAsync(
                    cancellationToken
                );

            // Kiem tra 3 bang bat buoc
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
                cancellationToken
            );

            var tableCount = Convert.ToInt32(result);

            // Neu thieu bang, tra ve 503
            if (tableCount != 3)
            {
                logger.LogWarning(
                    "Database is missing required tables. Found: {Count}",
                    tableCount
                );

                return Results.Json(
                    new
                    {
                        status = "unhealthy",
                        reason = "Required tables are missing",
                        tables = tableCount
                    },
                    statusCode: 503
                );
            }

            logger.LogInformation(
                "PostgreSQL health check successful"
            );

            return Results.Ok(
                new
                {
                    status = "healthy",
                    database = "iot_monitoring",
                    tables = tableCount,
                    message = "PostgreSQL connection successful"
                }
            );
        }
        catch (OperationCanceledException)
            when (cancellationToken.IsCancellationRequested)
        {
            logger.LogInformation(
                "Database health check was cancelled"
            );

            return Results.StatusCode(503);
        }
        catch (PostgresException ex)
        {
            logger.LogError(
                ex,
                "PostgreSQL error. SQLSTATE: {SqlState}",
                ex.SqlState
            );

            return Results.Json(
                new
                {
                    status = "unhealthy",
                    reason = "PostgreSQL query failed",
                    errorCode = ex.SqlState
                },
                statusCode: 503
            );
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Failed to connect to PostgreSQL"
            );

            return Results.Json(
                new
                {
                    status = "unhealthy",
                    reason = "Database connection failed"
                },
                statusCode: 503
            );
        }
    }
);

// ========================================
// 7. KHOI CHAY UNG DUNG
// ========================================
app.Run();
