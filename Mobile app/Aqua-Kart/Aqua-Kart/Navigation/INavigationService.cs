namespace Aqua_Kart.Navigation;

public interface INavigationService
{
    /// <summary>Replaces the root shell with the one for the given experience.</summary>
    void SwitchExperience(AppExperience experience);

    /// <summary>True while the startup shell (sign-in and status pages) is showing.</summary>
    bool IsStartupShell { get; }

    Task GoToAsync(
string route, IDictionary<string, object>? parameters = null);

    Task GoBackAsync();
}
