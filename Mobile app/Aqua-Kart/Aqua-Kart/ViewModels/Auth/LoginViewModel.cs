using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.ViewModels.Shared;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Auth;

public sealed partial class LoginViewModel : BaseViewModel
{
    private readonly IAuthService _auth;
    private readonly IAppFlow _flow;
    private readonly INavigationService _navigation;

    [ObservableProperty]
    private string _email = string.Empty;

    [ObservableProperty]
    private string _password = string.Empty;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasInfo))]
    private string? _infoMessage;

    public LoginViewModel(IAuthService auth, IAppFlow flow, INavigationService navigation)
    {
        _auth = auth;
        _flow = flow;
        _navigation = navigation;
    }

    public bool HasInfo => !string.IsNullOrEmpty(InfoMessage);

    [RelayCommand]
    private Task SignInAsync() => RunAsync(async () =>
    {
        InfoMessage = null;

        if (string.IsNullOrWhiteSpace(Email) || string.IsNullOrEmpty(Password))
        {
            ErrorMessage = "Enter your email and password.";
            return;
        }

        await _auth.SignInAsync(Email.Trim(), Password);
        Password = string.Empty;
        await _flow.OpenSignedInAsync();
    });

    [RelayCommand]
    private Task ForgotPasswordAsync() => RunAsync(async () =>
    {
        InfoMessage = null;

        if (string.IsNullOrWhiteSpace(Email))
        {
            ErrorMessage = "Enter your email first.";
            return;
        }

        await _auth.SendPasswordResetAsync(Email.Trim());
        InfoMessage = "If an account exists for this email, a reset link has been sent.";
    });

    [RelayCommand]
    private Task CreateAccountAsync() => RunAsync(() => _navigation.GoToAsync(Routes.Register));
}
