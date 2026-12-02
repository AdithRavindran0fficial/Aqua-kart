using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Dialogs;
using Aqua_Kart.Services.Orders;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>One order with its items, status timeline and a cancel button.</summary>
public sealed partial class OrderDetailsViewModel : BaseViewModel, IQueryAttributable
{
    private readonly IOrderService _orders;
    private readonly IDialogService _dialogs;
    private string _orderId = string.Empty;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasOrder))]
    private OrderDetails? _order;

    public OrderDetailsViewModel(IOrderService orders, IDialogService dialogs)
    {
        _orders = orders;
        _dialogs = dialogs;
    }

    public bool HasOrder => Order is not null;

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (query.TryGetValue(Routes.OrderIdParameter, out var id) && id is string orderId)
            _orderId = orderId;
    }

    /// <summary>Called each time the page is shown, so a status change made by the admin appears.</summary>
    [RelayCommand]
    public async Task LoadAsync()
    {
        if (_orderId.Length == 0)
            return;

        await RunAsync(async () => Order = await _orders.GetAsync(_orderId));
    }

    [RelayCommand]
    private async Task CancelAsync()
    {
        if (Order is null)
            return;

        if (!await _dialogs.ConfirmAsync("Cancel order", $"Cancel order {Order.Heading}?", "Cancel order", "Keep order", DialogKind.Warning))
            return;

        if (await RunAsync(() => _orders.CancelAsync(Order.Id, string.Empty)))
            await LoadAsync();
    }
}
