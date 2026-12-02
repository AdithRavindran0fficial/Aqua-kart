using System.Collections.ObjectModel;
using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Dialogs;
using Aqua_Kart.Services.Orders;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

public sealed partial class OrdersViewModel : BaseViewModel
{
    private readonly IOrderService _orders;
    private readonly IDialogService _dialogs;
    private readonly INavigationService _navigation;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private bool _hasLoaded;

    public OrdersViewModel(IOrderService orders, IDialogService dialogs, INavigationService navigation)
    {
        _orders = orders;
        _dialogs = dialogs;
        _navigation = navigation;
    }

    public ObservableCollection<OrderSummary> Items { get; } = [];

    public bool IsEmpty => HasLoaded && Items.Count == 0;

    [RelayCommand]
    public async Task RefreshAsync()
    {
        await RunAsync(async () =>
        {
            var orders = await _orders.ListAsync();

            Items.Clear();

            foreach (var order in orders)
                Items.Add(order);

            HasLoaded = true;
            OnPropertyChanged(nameof(IsEmpty));
        });
    }

    [RelayCommand]
    private Task OpenAsync(OrderSummary order)
        => _navigation.GoToAsync(Routes.OrderDetails, new Dictionary<string, object> { [Routes.OrderIdParameter] = order.Id });

    [RelayCommand]
    private async Task CancelAsync(OrderSummary order)
    {
        if (!await _dialogs.ConfirmAsync("Cancel order", $"Cancel order {order.Heading}?", "Cancel order", "Keep order", DialogKind.Warning))
            return;

        if (await RunAsync(() => _orders.CancelAsync(order.Id, string.Empty)))
            await RefreshAsync();
    }
}
