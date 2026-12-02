using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Shopping;
using Aqua_Kart.ViewModels.Catalog;

namespace Aqua_Kart.Views.Catalog;

public partial class ProductListPage : ContentPage
{
    private readonly ProductListViewModel _viewModel;
    private readonly IShoppingGate _gate;
    private readonly INavigationService _navigation;

    public ProductListPage(ProductListViewModel viewModel, IShoppingGate gate, INavigationService navigation)
    {
        InitializeComponent();
        BindingContext = _viewModel = viewModel;
        _gate = gate;
        _navigation = navigation;
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        await _viewModel.LoadFirstTimeAsync();
    }

    private async void OnProductOpened(object? sender, Product product)
        => await _navigation.GoToAsync(Routes.ProductDetails, new Dictionary<string, object> { [Routes.ProductParameter] = product });

    private async void OnAddClicked(object? sender, Product product)
        => await _gate.AddToCartAsync(product);
}
