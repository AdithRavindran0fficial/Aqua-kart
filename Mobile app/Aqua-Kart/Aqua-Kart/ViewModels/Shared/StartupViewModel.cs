using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Auth;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

public sealed partial class StartupViewModel : BaseViewModel
{
    private readonly IAuthService _auth;
    private readonly IAppFlow _flow;
    private readonly INavigationService _navigation;

    public StartupViewModel(IAuthService auth, IAppFlow flow, INavigationService navigation)
    {
        _auth = auth;
        _flow = flow;
        _navigation = navigation;
    }

    [RelayCommand]
    private Task StartAsync() => RunAsync(async () =>
    {
        if (_auth.IsSignedIn)
            await _flow.OpenSignedInAsync();
        else
            _navigation.SwitchExperience(AppExperience.Customer); // guests start on the home page
    });

    [RelayCommand]
    private Task SignOutAsync() => RunAsync(_flow.SignOutAsync);
}
