
using System.Text;
using RabbitMQ.Client;

namespace Sensor.Api.Services;

public class RabbitMqPublisher
{
    private readonly IConfiguration _configuration;

    public RabbitMqPublisher(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task PublishAsync(
        string message,
        CancellationToken cancellationToken = default)
    {
        var host = _configuration["RabbitMQ:Host"]
            ?? throw new InvalidOperationException(
                "RabbitMQ Host is missing");

        var username = _configuration["RabbitMQ:Username"]
            ?? throw new InvalidOperationException(
                "RabbitMQ Username is missing");

        var password = _configuration["RabbitMQ:Password"]
            ?? throw new InvalidOperationException(
                "RabbitMQ Password is missing");

        var port = _configuration.GetValue<int>(
            "RabbitMQ:Port", 5672);

        var factory = new ConnectionFactory
        {
            HostName = host,
            Port = port,
            UserName = username,
            Password = password
        };

        await using var connection =
            await factory.CreateConnectionAsync(
                cancellationToken);

        await using var channel =
            await connection.CreateChannelAsync(
                cancellationToken: cancellationToken);

        // Khai báo queue Classic, Durable
        await channel.QueueDeclareAsync(
            queue: "sensor.readings",
            durable: true,
            exclusive: false,
            autoDelete: false,
            arguments: new Dictionary<string, object?>
            {
                ["x-queue-type"] = "classic"
            },
            cancellationToken: cancellationToken);

        var body = Encoding.UTF8.GetBytes(message);

        var properties = new BasicProperties
        {
            Persistent = true,
            ContentType = "application/json"
        };

        await channel.BasicPublishAsync(
            exchange: "",
            routingKey: "sensor.readings",
            mandatory: true,
            basicProperties: properties,
            body: body,
            cancellationToken: cancellationToken);
    }
}
