using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Shopping;
using Aqua_Kart.ViewModels.Home;

namespace Aqua_Kart.Views.Home;

public partial class ShopHomePage : ContentPage
{
    private readonly ShopHomeViewModel _viewModel;
    private readonly IShoppingGate _gate;
    private readonly INavigationService _navigation;
    private readonly IDispatcherTimer _bannerTimer;

    public ShopHomePage(ShopHomeViewModel viewModel, IShoppingGate gate, INavigationService navigation)
    {
        InitializeComponent();
        BindingContext = _viewModel = viewModel;
        _gate = gate;
        _navigation = navigation;

        // Moves to the next banner every few seconds
        _bannerTimer = Dispatcher.CreateTimer();
        _bannerTimer.Interval = TimeSpan.FromSeconds(4);
        _bannerTimer.Tick += (_, _) => ShowNextBanner();
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        _viewModel.Refresh();
        _bannerTimer.Start();
        await _viewModel.LoadFirstTimeAsync();
    }

    protected override void OnDisappearing()
    {
        base.OnDisappearing();
        _bannerTimer.Stop();
    }

    private void ShowNextBanner()
    {
        var count = _viewModel.Banners.Count;

        if (count > 1)
            BannerCarousel.Position = (BannerCarousel.Position + 1) % count;
    }

    private async void OnProductOpened(object? sender, Product product)
        => await _navigation.GoToAsync(Routes.ProductDetails, new Dictionary<string, object> { [Routes.ProductParameter] = product });

    private async void OnAddClicked(object? sender, Product product)
        => await _gate.AddToCartAsync(product);
}
