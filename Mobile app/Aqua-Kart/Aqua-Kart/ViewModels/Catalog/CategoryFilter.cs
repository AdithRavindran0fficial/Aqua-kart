using CommunityToolkit.Mvvm.ComponentModel;

namespace Aqua_Kart.ViewModels.Catalog;

/// <summary>One button in the category bar. An empty Id means "All".</summary>
public sealed partial class CategoryFilter : ObservableObject
{
    [ObservableProperty]
    private bool _isSelected;

    public CategoryFilter(string id, string name)
    {
        Id = id;
        Name = name;
    }

    public string Id { get; }
    public string Name { get; }
}
