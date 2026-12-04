
namespace Sensor.Api.Models;

public class Sensor
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string SensorType { get; set; } = string.Empty;

    public string Unit { get; set; } = string.Empty;

    public double MinThreshold { get; set; }

    public double MaxThreshold { get; set; }

    public DateTime CreatedAt { get; set; }
}
