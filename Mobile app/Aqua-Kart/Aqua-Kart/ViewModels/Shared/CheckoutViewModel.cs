using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Dialogs;
using Aqua_Kart.Services.Orders;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

public sealed partial class CheckoutViewModel : BaseViewModel
{
    private readonly IOrderService _orders;
    private readonly IDialogService _dialogs;
    private readonly INavigationService _navigation;

    // One key per checkout attempt, so a retry after a timeout cannot place a second order
    private string _attemptKey = Guid.NewGuid().ToString("N");

    [ObservableProperty] private string _address = string.Empty;
    [ObservableProperty] private string _city = string.Empty;
    [ObservableProperty] private string _state = string.Empty;
    [ObservableProperty] private string _postalCode = string.Empty;

    public CheckoutViewModel(IOrderService orders, IDialogService dialogs, INavigationService navigation)
    {
        _orders = orders;
        _dialogs = dialogs;
        _navigation = navigation;
    }

    [RelayCommand]
    private async Task PlaceOrderAsync()
    {
        if (string.IsNullOrWhiteSpace(Address) || string.IsNullOrWhiteSpace(City)
            || string.IsNullOrWhiteSpace(State) || string.IsNullOrWhiteSpace(PostalCode))
        {
            ErrorMessage = "Enter the full delivery address.";
            return;
        }

        PlaceOrderResult? result = null;
        var address = new ShippingAddress { Address = Address, City = City, State = State, PostalCode = PostalCode };

        if (!await RunAsync(async () => result = await _orders.PlaceAsync(address, _attemptKey)) || result is null)
            return;

        _attemptKey = Guid.NewGuid().ToString("N");
        await _dialogs.ShowAsync("Order placed", $"Your order {result.OrderNumber} was placed. Pay cash on delivery.", DialogKind.Success);
        // Leave the checkout form first, so Back from My orders returns to the (now empty) cart
        await _navigation.GoBackAsync();
        await _navigation.GoToAsync(Routes.Orders);
    }
}
