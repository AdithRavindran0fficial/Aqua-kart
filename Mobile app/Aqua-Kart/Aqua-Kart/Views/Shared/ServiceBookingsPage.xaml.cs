using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Shared;

public partial class ServiceBookingsPage : ContentPage
{
    private readonly ServiceBookingsViewModel _viewModel;

    public ServiceBookingsPage(ServiceBookingsViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = _viewModel = viewModel;
    }

    // Also runs when coming back from the booking form, so a new booking shows up
    protected override async void OnAppearing()
    {
        base.OnAppearing();
        await _viewModel.RefreshAsync();
    }
}
