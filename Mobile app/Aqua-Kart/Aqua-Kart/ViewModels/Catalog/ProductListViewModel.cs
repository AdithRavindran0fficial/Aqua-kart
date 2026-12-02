using System.Collections.ObjectModel;
using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Catalog;
using Aqua_Kart.ViewModels.Shared;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Catalog;

/// <summary>Product list used by both customers and dealers.</summary>
public sealed partial class ProductListViewModel : BaseViewModel, IQueryAttributable
{
    private readonly ICatalogService _catalog;
    private List<Product> _allProducts = [];
    private string _selectedCategoryId = string.Empty;
    private bool _hasLoaded;

    [ObservableProperty]
    private string _searchText = string.Empty;

    [ObservableProperty]
    private bool _isRefreshing;

    [ObservableProperty]
    private string _emptyMessage = "Loading products...";

    // True while no product is shown (loading, failed or no match)
    [ObservableProperty]
    private bool _showEmptyState = true;

    public ProductListViewModel(ICatalogService catalog) => _catalog = catalog;

    public ObservableCollection<CategoryFilter> Categories { get; } = [];

    /// <summary>The products that match the search and category.</summary>
    public ObservableCollection<Product> Products { get; } = [];

    /// <summary>Applies the search or category chosen on the home page.</summary>
    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (!query.ContainsKey(Routes.QueryParameter) && !query.ContainsKey(Routes.CategoryParameter))
            return;

        // A missing value means "no search" or "all categories"
        _selectedCategoryId = query.TryGetValue(Routes.CategoryParameter, out var category) ? category as string ?? string.Empty : string.Empty;
        SearchText = query.TryGetValue(Routes.QueryParameter, out var search) ? search as string ?? string.Empty : string.Empty;

        foreach (var item in Categories)
            item.IsSelected = item.Id == _selectedCategoryId;

        ApplyFilter();
    }

    /// <summary>Loads once when the page first opens.</summary>
    public Task LoadFirstTimeAsync() => _hasLoaded ? Task.CompletedTask : LoadAsync();

    [RelayCommand]
    private async Task LoadAsync()
    {
        var loaded = await RunAsync(async () =>
        {
            var categories = await _catalog.GetCategoriesAsync();
            _allProducts = await _catalog.GetProductsAsync();
            ShowCategories(categories);
            _hasLoaded = true;
        });

        IsRefreshing = false;

        if (loaded)
            ApplyFilter();
        else if (HasError)
            EmptyMessage = "Pull down to try again.";
    }

    [RelayCommand]
    private void SelectCategory(CategoryFilter category)
    {
        _selectedCategoryId = category.Id;

        foreach (var item in Categories)
            item.IsSelected = item.Id == category.Id;

        ApplyFilter();
    }

    partial void OnSearchTextChanged(string value) => ApplyFilter();

    private void ShowCategories(List<Category> categories)
    {
        // Show everything if the chosen category no longer exists
        if (categories.All(category => category.Id != _selectedCategoryId))
            _selectedCategoryId = string.Empty;

        Categories.Clear();
        Categories.Add(new CategoryFilter(string.Empty, "All"));

        foreach (var category in categories)
            Categories.Add(new CategoryFilter(category.Id, category.Name));

        foreach (var item in Categories)
            item.IsSelected = item.Id == _selectedCategoryId;
    }

    private void ApplyFilter()
    {
        if (!_hasLoaded)
            return;

        var search = SearchText?.Trim() ?? string.Empty;
        var matches = _allProducts.Where(product =>
            (_selectedCategoryId.Length == 0 || product.CategoryId == _selectedCategoryId)
            && (search.Length == 0 || product.Name.Contains(search, StringComparison.OrdinalIgnoreCase)));

        Products.Clear();

        foreach (var product in matches)
            Products.Add(product);

        ShowEmptyState = Products.Count == 0;
        EmptyMessage = _allProducts.Count == 0 ? "No products yet." : "No products match your search.";
    }
}
