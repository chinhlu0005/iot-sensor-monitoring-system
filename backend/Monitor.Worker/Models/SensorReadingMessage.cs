
using System.Text.Json.Serialization;

namespace Monitor.Worker.Models;

public sealed class SensorReadingMessage
{
    [JsonPropertyName("readingId")]
    public required Guid ReadingId { get; init; }

    [JsonPropertyName("sensorId")]
    public required Guid SensorId { get; init; }

    [JsonPropertyName("value")]
    public required double Value { get; init; }

    [JsonPropertyName("recordedAt")]
    public required DateTimeOffset RecordedAt { get; init; }

    public bool IsValid()
    {
        return ReadingId != Guid.Empty
            && SensorId != Guid.Empty
            && double.IsFinite(Value)
            && RecordedAt != default;
    }
}
