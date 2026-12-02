using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Account;
using Aqua_Kart.Services.Auth;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>The profile tab. Visitors who are not signed in see a sign-in prompt instead.</summary>
public sealed partial class ProfileViewModel : BaseViewModel
{
    private readonly IAuthService _auth;
    private readonly IAccountService _account;
    private readonly IAppFlow _flow;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsGuest))]
    private bool _isSignedIn;

    [ObservableProperty]
    private string _name = string.Empty;

    [ObservableProperty]
    private string _initial = string.Empty;

    [ObservableProperty]
    private string _email = string.Empty;

    [ObservableProperty]
    private string _phone = string.Empty;

    [ObservableProperty]
    private string _roleText = string.Empty;

    [ObservableProperty]
    private string _businessName = string.Empty;

    [ObservableProperty]
    private bool _isDealer;

    public ProfileViewModel(IAuthService auth, IAccountService account, IAppFlow flow, INavigationService navigation)
    {
        _auth = auth;
        _account = account;
        _flow = flow;
        _navigation = navigation;
    }

    private readonly INavigationService _navigation;

    [RelayCommand]
    private Task OpenOrdersAsync() => _navigation.GoToAsync(Routes.Orders);

    [RelayCommand]
    private Task OpenServiceBookingsAsync() => _navigation.GoToAsync(Routes.ServiceBookings);

    [RelayCommand]
    private Task OpenNotificationsAsync() => _navigation.GoToAsync(Routes.Notifications);

    public bool IsGuest => !IsSignedIn;

    /// <summary>Called each time the page is shown.</summary>
    public async Task LoadAsync()
    {
        IsSignedIn = _auth.IsSignedIn;

        if (!IsSignedIn)
            return;

        await RunAsync(async () =>
        {
            var profile = await _account.GetProfileAsync();

            if (profile is null)
                return;

            Name = profile.Name;
            Initial = profile.Name.Length > 0 ? profile.Name[..1].ToUpperInvariant() : "?";
            Email = profile.Email;
            Phone = profile.Phone;
            IsDealer = profile.Role == UserRoles.Dealer;
            RoleText = IsDealer ? "Dealer" : "Customer";
            BusinessName = profile.BusinessName;
        });
    }

    [RelayCommand]
    private Task SignOutAsync() => RunAsync(_flow.SignOutAsync);
}
