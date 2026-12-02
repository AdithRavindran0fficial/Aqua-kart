namespace Aqua_Kart.Models;

/// <summary>An emoji and a soft colour for each kind of category, until categories have images.</summary>
public static class CategoryStyle
{
    public static string EmojiFor(string categoryName)
    {
        var name = categoryName.ToLowerInvariant();

        if (name.Contains("dispenser")) return "🚰";
        if (name.Contains("pump")) return "⚙️";
        if (name.Contains("filter")) return "🧪";
        if (name.Contains("spare")) return "🔩";
        return "💧";
    }

    public static Color TintFor(string categoryName)
    {
        var name = categoryName.ToLowerInvariant();

        if (name.Contains("dispenser")) return Color.FromArgb("#CFFAFE");
        if (name.Contains("pump")) return Color.FromArgb("#FEF3C7");
        if (name.Contains("filter")) return Color.FromArgb("#DCFCE7");
        if (name.Contains("spare")) return Color.FromArgb("#FCE7F3");
        return Color.FromArgb("#DBEAFE");
    }
}
