namespace Aqua_Kart.ViewModels.Home;

/// <summary>A slide in the banner at the top of the home page.</summary>
public sealed class PromoBanner
{
    public required string Title { get; init; }
    public required string Subtitle { get; init; }
    public required string Emoji { get; init; }

    /// <summary>The category opened when the banner is tapped.</summary>
    public required string CategoryName { get; init; }

    public required Brush Background { get; init; }

    public static List<PromoBanner> CreateDefaults() =>
    [
        new()
        {
            Title = "Pure water, every drop",
            Subtitle = "RO, UV and alkaline purifiers for your home",
            Emoji = "💧",
            CategoryName = "Purifiers",
            Background = Gradient("#06B6D4", "#1D4ED8")
        },
        new()
        {
            Title = "Hot, cold or normal",
            Subtitle = "Dispensers for homes and offices",
            Emoji = "🚰",
            CategoryName = "Dispensers",
            Background = Gradient("#14B8A6", "#0F766E")
        },
        new()
        {
            Title = "Keep it running",
            Subtitle = "Genuine filters for fresh, safe water",
            Emoji = "🧪",
            CategoryName = "Filters",
            Background = Gradient("#8B5CF6", "#4338CA")
        },
        new()
        {
            Title = "Move water with ease",
            Subtitle = "Pumps for homes and borewells",
            Emoji = "⚙️",
            CategoryName = "Pumps",
            Background = Gradient("#F59E0B", "#C2410C")
        }
    ];

    private static LinearGradientBrush Gradient(string from, string to) => new(
        new GradientStopCollection
        {
            new GradientStop(Color.FromArgb(from), 0f),
            new GradientStop(Color.FromArgb(to), 1f)
        },
        new Point(0, 0),
        new Point(1, 1));
}
