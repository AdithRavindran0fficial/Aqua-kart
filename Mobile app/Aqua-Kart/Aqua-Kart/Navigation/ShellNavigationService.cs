using Aqua_Kart.Views.Customer;
using Aqua_Kart.Views.Dealer;

namespace Aqua_Kart.Navigation;

public sealed class ShellNavigationService : INavigationService
{
    private readonly IServiceProvider _services;

    public ShellNavigationService(IServiceProvider services) => _services = services;

    public void SwitchExperience(AppExperience experience)
    {
        Shell shell = experience switch
        {
            AppExperience.Customer => _services.GetRequiredService<CustomerShell>(),
            AppExperience.Dealer => _services.GetRequiredService<DealerShell>(),
            _ => _services.GetRequiredService<AppShell>()
        };

        var window = Application.Current?.Windows.FirstOrDefault()
            ?? throw new InvalidOperationException("No active window.");

        MainThread.BeginInvokeOnMainThread(() => window.Page = shell);
    }

    public bool IsStartupShell => Shell.Current is AppShell;

    public Task GoToAsync(
string route, IDictionary<string, object>? parameters = null)
    {
        var shell = Shell.Current ?? throw new InvalidOperationException("No active shell.");
        return parameters is null
            ? MainThread.InvokeOnMainThreadAsync(() => shell.GoToAsync(route))
            : MainThread.InvokeOnMainThreadAsync(() => shell.GoToAsync(route, parameters));
    }

    public Task GoBackAsync()
        => MainThread.InvokeOnMainThreadAsync(() => (Shell.Current ?? throw new InvalidOperationException("No active shell.")).GoToAsync(".."));
}
