using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Dialogs;
using Aqua_Kart.Services.ServiceBookings;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>The form for booking a service visit.</summary>
public sealed partial class BookServiceViewModel : BaseViewModel
{
    private readonly IServiceBookingService _bookings;
    private readonly IDialogService _dialogs;
    private readonly INavigationService _navigation;

    [ObservableProperty] private int _typeIndex;
    [ObservableProperty] private string _productName = string.Empty;
    [ObservableProperty] private string _description = string.Empty;
    [ObservableProperty] private string _address = string.Empty;
    [ObservableProperty] private string _city = string.Empty;
    [ObservableProperty] private string _state = string.Empty;
    [ObservableProperty] private string _postalCode = string.Empty;
    [ObservableProperty] private DateTime _preferredDate = DateTime.Today.AddDays(1);

    public BookServiceViewModel(IServiceBookingService bookings, IDialogService dialogs, INavigationService navigation)
    {
        _bookings = bookings;
        _dialogs = dialogs;
        _navigation = navigation;
    }

    public IReadOnlyList<string> TypeNames { get; } = ServiceTypes.All.Select(type => type.Label).ToList();

    /// <summary>Earliest date the picker allows.</summary>
    public DateTime MinimumDate => DateTime.Today;

    [RelayCommand]
    private async Task BookAsync()
    {
        if (string.IsNullOrWhiteSpace(Description))
        {
            ErrorMessage = "Describe what you need.";
            return;
        }

        if (string.IsNullOrWhiteSpace(Address) || string.IsNullOrWhiteSpace(City)
            || string.IsNullOrWhiteSpace(State) || string.IsNullOrWhiteSpace(PostalCode))
        {
            ErrorMessage = "Enter the full service address.";
            return;
        }

        var type = ServiceTypes.All[Math.Clamp(TypeIndex, 0, ServiceTypes.All.Length - 1)].Value;
        var address = new ShippingAddress { Address = Address, City = City, State = State, PostalCode = PostalCode };

        if (!await RunAsync(() => _bookings.CreateAsync(type, ProductName.Trim(), Description.Trim(), address, PreferredDate)))
            return;

        Reset();
        await _dialogs.ShowAsync("Service booked", "We received your request. You will be notified when it is confirmed.", DialogKind.Success);
        // The form is opened from the bookings list. Going back shows it again, and it reloads itself.
        await _navigation.GoBackAsync();
    }

    // So the next visit to the form starts empty
    private void Reset()
    {
        TypeIndex = 0;
        ProductName = Description = Address = City = State = PostalCode = string.Empty;
        PreferredDate = DateTime.Today.AddDays(1);
    }
}
