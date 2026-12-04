
using System.ComponentModel.DataAnnotations;

namespace Sensor.Api.DTOs;

public class CreateSensorReadingRequest
{
    [Required]
    public double? Value { get; set; }

    public DateTimeOffset? RecordedAt { get; set; }
}
