using Aqua_Kart.Models;

namespace Aqua_Kart.ViewModels.Home;

/// <summary>A category button on the home page.</summary>
public sealed class CategoryTile
{
    public CategoryTile(Category category)
    {
        Id = category.Id;
        Name = category.Name;
        Emoji = CategoryStyle.EmojiFor(category.Name);
        Tint = CategoryStyle.TintFor(category.Name);
    }

    public string Id { get; }
    public string Name { get; }
    public string Emoji { get; }
    public Color Tint { get; }
}
