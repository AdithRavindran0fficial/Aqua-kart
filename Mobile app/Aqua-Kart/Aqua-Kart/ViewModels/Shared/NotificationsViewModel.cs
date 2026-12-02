using System.Collections.ObjectModel;
using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Notifications;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

public sealed partial class NotificationsViewModel : BaseViewModel
{
    private readonly IInboxService _inbox;
    private readonly INavigationService _navigation;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private bool _hasLoaded;

    [ObservableProperty]
    private int _unreadCount;

    public NotificationsViewModel(IInboxService inbox, INavigationService navigation)
    {
        _inbox = inbox;
        _navigation = navigation;
    }

    public ObservableCollection<AppNotification> Items { get; } = [];

    public bool IsEmpty => HasLoaded && Items.Count == 0;

    [RelayCommand]
    public async Task RefreshAsync()
    {
        await RunAsync(async () =>
        {
            var result = await _inbox.ListAsync();

            Items.Clear();

            foreach (var item in result.Notifications)
                Items.Add(item);

            UnreadCount = result.UnreadCount;
            HasLoaded = true;
            OnPropertyChanged(nameof(IsEmpty));
        });
    }

    [RelayCommand]
    private async Task OpenAsync(AppNotification item)
    {
        if (!item.IsRead && await RunAsync(() => _inbox.MarkReadAsync(item.Id)))
        {
            item.IsRead = true;
            await RefreshAsync();
        }

        if (item.OrderId.Length > 0)
            // Straight to the order the message is about
            await _navigation.GoToAsync(Routes.OrderDetails, new Dictionary<string, object> { [Routes.OrderIdParameter] = item.OrderId });
    }

    [RelayCommand]
    private async Task MarkAllReadAsync()
    {
        if (await RunAsync(_inbox.MarkAllReadAsync))
            await RefreshAsync();
    }
}
