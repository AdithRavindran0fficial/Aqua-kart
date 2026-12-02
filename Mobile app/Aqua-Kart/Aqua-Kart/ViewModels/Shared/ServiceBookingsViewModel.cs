using System.Collections.ObjectModel;
using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Dialogs;
using Aqua_Kart.Services.ServiceBookings;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>The user's own service bookings.</summary>
public sealed partial class ServiceBookingsViewModel : BaseViewModel
{
    private readonly IServiceBookingService _bookings;
    private readonly IDialogService _dialogs;
    private readonly INavigationService _navigation;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    private bool _hasLoaded;

    public ServiceBookingsViewModel(IServiceBookingService bookings, IDialogService dialogs, INavigationService navigation)
    {
        _bookings = bookings;
        _dialogs = dialogs;
        _navigation = navigation;
    }

    public ObservableCollection<ServiceBooking> Items { get; } = [];

    public bool IsEmpty => HasLoaded && Items.Count == 0;

    [RelayCommand]
    public async Task RefreshAsync()
    {
        await RunAsync(async () =>
        {
            var bookings = await _bookings.ListAsync();

            Items.Clear();

            foreach (var booking in bookings)
                Items.Add(booking);

            HasLoaded = true;
            OnPropertyChanged(nameof(IsEmpty));
        });
    }

    [RelayCommand]
    private Task NewBookingAsync() => _navigation.GoToAsync(Routes.BookService);

    [RelayCommand]
    private async Task CancelAsync(ServiceBooking booking)
    {
        if (!await _dialogs.ConfirmAsync("Cancel booking", $"Cancel your {booking.Heading.ToLowerInvariant()} booking?", "Cancel booking", "Keep booking", DialogKind.Warning))
            return;

        if (await RunAsync(() => _bookings.CancelAsync(booking.Id)))
            await RefreshAsync();
    }
}
