
using Monitor.Worker;
using Monitor.Worker.Services;
using Npgsql;

var builder = Host.CreateApplicationBuilder(args);

// Cấu hình kết nối PostgreSQL
var connectionString = builder.Configuration
    .GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "PostgreSQL connection string is missing.");

builder.Services.AddSingleton<NpgsqlDataSource>(
    _ => NpgsqlDataSource.Create(connectionString));

// Đăng ký Repository
builder.Services.AddSingleton<ReadingRepository>();

// Đăng ký Worker Service
builder.Services.AddHostedService<Worker>();

var host = builder.Build();

await host.RunAsync();
