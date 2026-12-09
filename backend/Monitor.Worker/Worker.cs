
using System.Text.Json;
using Monitor.Worker.Models;
using Monitor.Worker.Services;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;

namespace Monitor.Worker;

public sealed class Worker : BackgroundService
{
    private readonly IConfiguration _configuration;
    private readonly ReadingRepository _repository;
    private readonly ILogger<Worker> _logger;

    public Worker(
        IConfiguration configuration,
        ReadingRepository repository,
        ILogger<Worker> logger)
    {
        _configuration = configuration;
        _repository = repository;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        var factory = new ConnectionFactory
        {
            HostName = _configuration["RabbitMQ:Host"]
                ?? "localhost",

            Port = _configuration.GetValue<int>(
                "RabbitMQ:Port", 5672),

            UserName = _configuration["RabbitMQ:Username"]
                ?? "iot_user",

            Password = _configuration["RabbitMQ:Password"]
                ?? throw new InvalidOperationException(
                    "RabbitMQ password is missing."),

            AutomaticRecoveryEnabled = true,

            NetworkRecoveryInterval =
                TimeSpan.FromSeconds(5)
        };

        string queueName =
            _configuration["RabbitMQ:QueueName"]
            ?? "sensor.readings";

        ushort prefetchCount =
            _configuration.GetValue<ushort>(
                "RabbitMQ:PrefetchCount", 10);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var connection =
                    await factory.CreateConnectionAsync(
                        stoppingToken);

                await using var channel =
                    await connection.CreateChannelAsync(
                        cancellationToken: stoppingToken);

                await channel.QueueDeclareAsync(
                    queue: queueName,
                    durable: true,
                    exclusive: false,
                    autoDelete: false,
                    arguments: new Dictionary<string, object?>
                    {
                        ["x-queue-type"] = "classic"
                    },
                    cancellationToken: stoppingToken);

                await channel.BasicQosAsync(
                    prefetchSize: 0,
                    prefetchCount: prefetchCount,
                    global: false,
                    cancellationToken: stoppingToken);

                var consumer =
                    new AsyncEventingBasicConsumer(channel);

                consumer.ReceivedAsync += async (_, args) =>
                {
                    await ProcessMessageAsync(
                        channel,
                        args,
                        stoppingToken);
                };

                string consumerTag =
                    await channel.BasicConsumeAsync(
                        queue: queueName,
                        autoAck: false,
                        consumer: consumer,
                        cancellationToken: stoppingToken);

                _logger.LogInformation(
                    "Monitor Worker connected to RabbitMQ.");

                _logger.LogInformation(
                    "Listening on queue: {QueueName}",
                    queueName);

                try
                {
                    await Task.Delay(
                        Timeout.Infinite,
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    if (channel.IsOpen)
                    {
                        await channel.BasicCancelAsync(
                            consumerTag);
                    }
                }
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                if (stoppingToken.IsCancellationRequested)
                    break;

                _logger.LogError(
                    ex,
                    "Worker connection failed. " +
                    "Retrying in 5 seconds.");

                try
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(5),
                        stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }
        }

        _logger.LogInformation(
            "Monitor Worker stopped.");
    }

    private async Task ProcessMessageAsync(
        IChannel channel,
        BasicDeliverEventArgs args,
        CancellationToken cancellationToken)
    {
        try
        {
            // Chuyển JSON thành đối tượng C#
            var reading =
                JsonSerializer
                    .Deserialize<SensorReadingMessage>(
                        args.Body.Span);

            // Kiểm tra thông điệp hợp lệ
            if (reading is null || !reading.IsValid())
            {
                throw new InvalidDataException(
                    "Invalid sensor reading.");
            }

            // Lưu dữ liệu và kiểm tra ngưỡng
            await _repository.SaveAsync(
                reading,
                cancellationToken);
        }
        catch (OperationCanceledException)
            when (cancellationToken.IsCancellationRequested)
        {
            // Không ACK khi ứng dụng đang dừng.
            // RabbitMQ sẽ gửi lại message khi channel đóng.
            return;
        }
        catch (Exception ex)
            when (ex is JsonException
                or InvalidDataException)
        {
            _logger.LogWarning(
                ex,
                "Invalid message rejected.");

            await channel.BasicNackAsync(
                deliveryTag: args.DeliveryTag,
                multiple: false,
                requeue: false,
                cancellationToken: cancellationToken);

            return;
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Failed to process sensor reading.");

            // Tránh retry liên tục khi database gặp lỗi
            await Task.Delay(
                TimeSpan.FromSeconds(5),
                cancellationToken);

            await channel.BasicNackAsync(
                deliveryTag: args.DeliveryTag,
                multiple: false,
                requeue: true,
                cancellationToken: cancellationToken);

            return;
        }

        // Chỉ ACK sau khi lưu thành công
        await channel.BasicAckAsync(
            deliveryTag: args.DeliveryTag,
            multiple: false,
            cancellationToken: cancellationToken);
    }
}
