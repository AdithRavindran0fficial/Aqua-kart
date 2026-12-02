using System.Collections.ObjectModel;
using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.Services.Catalog;
using Aqua_Kart.ViewModels.Shared;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Home;

/// <summary>The home page. It works for visitors who are not signed in.</summary>
public sealed partial class ShopHomeViewModel : BaseViewModel
{
    private const int FeaturedCount = 8;

    private readonly ICatalogService _catalog;
    private readonly IAuthService _auth;
    private readonly INavigationService _navigation;
    private List<Category> _categories = [];
    private bool _hasLoaded;

    [ObservableProperty]
    private string _greeting = string.Empty;

    [ObservableProperty]
    private string _searchText = string.Empty;

    [ObservableProperty]
    private bool _isRefreshing;

    [ObservableProperty]
    private string _emptyMessage = "Loading products...";

    // True until at least one product is shown
    [ObservableProperty]
    private bool _showEmptyState = true;

    [ObservableProperty]
    private string _featuredTitle = "Featured";

    [ObservableProperty]
    private bool _hasFeatured;

    public ShopHomeViewModel(ICatalogService catalog, IAuthService auth, INavigationService navigation)
    {
        _catalog = catalog;
        _auth = auth;
        _navigation = navigation;
        Refresh();
    }

    public ObservableCollection<PromoBanner> Banners { get; } = new(PromoBanner.CreateDefaults());
    public ObservableCollection<CategoryTile> Categories { get; } = [];
    public ObservableCollection<Product> Featured { get; } = [];
    public ObservableCollection<Product> Products { get; } = [];

    /// <summary>Called each time the page is shown.</summary>
    public void Refresh()
        => Greeting = _auth.IsSignedIn ? "Welcome back 👋" : "Hello there 👋";

    /// <summary>Loads once when the page first opens.</summary>
    public Task LoadFirstTimeAsync() => _hasLoaded ? Task.CompletedTask : LoadAsync();

    [RelayCommand]
    private async Task LoadAsync()
    {
        List<Product> products = [];

        var loaded = await RunAsync(async () =>
        {
            _categories = await _catalog.GetCategoriesAsync();
            products = await _catalog.GetProductsAsync();
        });

        IsRefreshing = false;

        if (!loaded)
        {
            if (HasError)
                EmptyMessage = "Pull down to try again.";
            return;
        }

        _hasLoaded = true;
        Show(products);
    }

    [RelayCommand]
    private Task SearchAsync() => OpenShopAsync(SearchText.Trim(), string.Empty);

    [RelayCommand]
    private Task OpenCategoryAsync(CategoryTile tile) => OpenShopAsync(string.Empty, tile.Id);

    [RelayCommand]
    private Task OpenBannerAsync(PromoBanner banner)
    {
        var category = _categories.FirstOrDefault(item =>
            item.Name.Contains(banner.CategoryName, StringComparison.OrdinalIgnoreCase));

        return OpenShopAsync(string.Empty, category?.Id ?? string.Empty);
    }

    [RelayCommand]
    private Task SeeAllAsync() => OpenShopAsync(string.Empty, string.Empty);

    // The Shop tab applies the search text and the category
    private Task OpenShopAsync(string search, string categoryId)
        => _navigation.GoToAsync($"//{Routes.Shop}", new Dictionary<string, object>
        {
            [Routes.QueryParameter] = search,
            [Routes.CategoryParameter] = categoryId
        });

    private void Show(List<Product> products)
    {
        Categories.Clear();
        foreach (var category in _categories)
            Categories.Add(new CategoryTile(category));

        Products.Clear();
        foreach (var product in products)
            Products.Add(product);

        // Products chosen in the admin panel, or the first ones in stock
        var featured = products.Where(product => product.IsFeatured).Take(FeaturedCount).ToList();
        FeaturedTitle = featured.Count > 0 ? "Featured" : "Popular picks";

        if (featured.Count == 0)
            featured = products.Where(product => product.InStock).Take(FeaturedCount).ToList();

        Featured.Clear();
        foreach (var product in featured)
            Featured.Add(product);

        HasFeatured = Featured.Count > 0;
        ShowEmptyState = Products.Count == 0;
        EmptyMessage = "No products yet.";
    }
}
