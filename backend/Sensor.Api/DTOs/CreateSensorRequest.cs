
using System.ComponentModel.DataAnnotations;

namespace Sensor.Api.DTOs;

public class CreateSensorRequest
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public required string Name { get; set; }

    [Required]
    [StringLength(30, MinimumLength = 1)]
    public required string SensorType { get; set; }

    [Required]
    [StringLength(20, MinimumLength = 1)]
    public required string Unit { get; set; }

    public double MinThreshold { get; set; }

    public double MaxThreshold { get; set; }
}
