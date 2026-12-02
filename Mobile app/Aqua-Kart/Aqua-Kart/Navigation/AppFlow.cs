using Aqua_Kart.Models;
using Aqua_Kart.Services.Account;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.Services.Notifications;

namespace Aqua_Kart.Navigation;

public sealed class AppFlow : IAppFlow
{
    private readonly IAuthService _auth;
    private readonly IAccountService _account;
    private readonly INavigationService _navigation;
    private readonly IPushNotificationService _push;

    public AppFlow(
        IAuthService auth,
        IAccountService account,
        INavigationService navigation,
        IPushNotificationService push)
    {
        _auth = auth;
        _account = account;
        _navigation = navigation;
        _push = push;
    }

    public async Task OpenSignedInAsync()
    {
        var profile = await _account.GetProfileAsync();

        // The account exists but the details were never saved
        if (profile is null)
        {
            await ShowInStartupShellAsync($"//{Routes.Login}/{Routes.Register}");
            return;
        }

        // Not awaited, so the permission question does not delay the next screen
        _ = _push.RegisterAsync();

        // This only chooses the screen. The server checks every request again.
        var isDealer = profile.Role == UserRoles.Dealer;

        if (profile.IsBlocked || (isDealer && profile.DealerStatus != "approved"))
        {
            await ShowInStartupShellAsync(
                $"//{Routes.AccountStatus}",
                new Dictionary<string, object> { [Routes.ProfileParameter] = profile });
            return;
        }

        _navigation.SwitchExperience(isDealer ? AppExperience.Dealer : AppExperience.Customer);
    }

    // These pages belong to the startup shell. From the shopping screens, such as a visitor
    // signing in, the startup shell is opened again and chooses the page itself.
    private async Task ShowInStartupShellAsync(string route, IDictionary<string, object>? parameters = null)
    {
        if (_navigation.IsStartupShell)
            await _navigation.GoToAsync(route, parameters);
        else
            _navigation.SwitchExperience(AppExperience.Startup);
    }

    public async Task SignOutAsync()

    {
        // First, while the user can still call the server
        await _push.UnregisterAsync();
        await _auth.SignOutAsync();

        // A new startup shell opens the home page, with no earlier screens to go back to
        _navigation.SwitchExperience(AppExperience.Startup);
    }
}
