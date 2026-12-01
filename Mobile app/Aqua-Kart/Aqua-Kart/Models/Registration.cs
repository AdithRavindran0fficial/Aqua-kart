using System.Text.Json.Serialization;

namespace Aqua_Kart.Models;

/// <summary>The details sent to the server when a user registers.</summary>
public sealed class Registration
{
    public required string Role { get; init; }
    public required string Name { get; init; }
    public required string Phone { get; init; }

    // Dealers only. The server rejects these fields for customers, so null is left out.
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? BusinessName { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? BusinessAddress { get; init; }
}
