using Aqua_Kart.Models;
using Aqua_Kart.Services.Shopping;
using Aqua_Kart.ViewModels.Catalog;

namespace Aqua_Kart.Views.Catalog;

public partial class ProductListPage : ContentPage
{
    private readonly ProductListViewModel _viewModel;
    private readonly IShoppingGate _gate;

    public ProductListPage(ProductListViewModel viewModel, IShoppingGate gate)
    {
        InitializeComponent();
        BindingContext = _viewModel = viewModel;
        _gate = gate;
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        await _viewModel.LoadFirstTimeAsync();
    }

    private async void OnAddClicked(object? sender, Product product)
        => await _gate.AddToCartAsync(product);
}
