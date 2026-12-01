using System.Net;
using System.Text.RegularExpressions;
using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Account;
using Aqua_Kart.Services.Api;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.ViewModels.Shared;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Auth;

public sealed partial class RegisterViewModel : BaseViewModel
{
    private readonly IAuthService _auth;
    private readonly IAccountService _account;
    private readonly IAppFlow _flow;
    private readonly INavigationService _navigation;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsDealer))]
    private bool _isCustomer = true;

    // False when the account already exists and only the details are missing
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsSignedIn))]
    private bool _needsAccount = true;

    [ObservableProperty]
    private string _email = string.Empty;

    [ObservableProperty]
    private string _password = string.Empty;

    [ObservableProperty]
    private string _confirmPassword = string.Empty;

    [ObservableProperty]
    private string _name = string.Empty;

    [ObservableProperty]
    private string _phone = string.Empty;

    [ObservableProperty]
    private string _businessName = string.Empty;

    [ObservableProperty]
    private string _businessAddress = string.Empty;

    public RegisterViewModel(IAuthService auth, IAccountService account, IAppFlow flow, INavigationService navigation)
    {
        _auth = auth;
        _account = account;
        _flow = flow;
        _navigation = navigation;
    }

    public bool IsDealer => !IsCustomer;
    public bool IsSignedIn => !NeedsAccount;

    /// <summary>Called each time the page is shown.</summary>
    public void Refresh() => NeedsAccount = !_auth.IsSignedIn;

    [RelayCommand]
    private void ChooseCustomer() => IsCustomer = true;

    [RelayCommand]
    private void ChooseDealer() => IsCustomer = false;

    [RelayCommand]
    private Task SubmitAsync() => RunAsync(async () =>
    {
        ErrorMessage = Validate();
        if (HasError)
            return;

        // Step 1: create the account in Firebase Authentication
        if (NeedsAccount)
        {
            await _auth.CreateAccountAsync(Email.Trim(), Password);
            // If step 2 fails, pressing the button again only repeats step 2
            NeedsAccount = false;
            Password = ConfirmPassword = string.Empty;
        }

        // Step 2: the server saves the profile and sets the status
        try
        {
            await _account.RegisterAsync(new Registration
            {
                Role = IsDealer ? UserRoles.Dealer : UserRoles.Customer,
                Name = Name.Trim(),
                Phone = Phone.Trim(),
                BusinessName = IsDealer ? BusinessName.Trim() : null,
                BusinessAddress = IsDealer ? BusinessAddress.Trim() : null
            });
        }
        catch (ApiException ex) when (ex.StatusCode == HttpStatusCode.Conflict)
        {
            // Already saved by an earlier attempt, so continue
        }

        await _flow.OpenSignedInAsync();
    });

    [RelayCommand]
    private Task GoBackAsync() => _navigation.GoBackAsync();

    [RelayCommand]
    private Task SignOutAsync() => RunAsync(_flow.SignOutAsync);

    // The same rules as the server, to give quick feedback
    private string? Validate()
    {
        if (NeedsAccount)
        {
            if (string.IsNullOrWhiteSpace(Email))
                return "Enter your email.";
            if (Password.Length < 6)
                return "The password must have at least 6 characters.";
            if (Password != ConfirmPassword)
                return "The passwords do not match.";
        }

        if (string.IsNullOrWhiteSpace(Name))
            return "Enter your name.";
        if (!PhonePattern().IsMatch(Phone.Trim()))
            return "Enter a valid phone number.";
        if (IsDealer && string.IsNullOrWhiteSpace(BusinessName))
            return "Enter your business name.";
        if (IsDealer && string.IsNullOrWhiteSpace(BusinessAddress))
            return "Enter your business address.";

        return null;
    }

    [GeneratedRegex(@"^[0-9+\-() ]{7,20}$")]
    private static partial Regex PhonePattern();
}
