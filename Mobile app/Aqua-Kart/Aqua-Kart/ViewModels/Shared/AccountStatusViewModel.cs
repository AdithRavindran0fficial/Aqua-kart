using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>Shown to blocked users and to dealers who are not approved.</summary>
public sealed partial class AccountStatusViewModel : BaseViewModel, IQueryAttributable
{
    private readonly IAppFlow _flow;

    [ObservableProperty]
    private string _heading = string.Empty;

    [ObservableProperty]
    private string _message = string.Empty;

    public AccountStatusViewModel(IAppFlow flow) => _flow = flow;

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (!query.TryGetValue(Routes.ProfileParameter, out var value) || value is not UserProfile profile)
            return;

        if (profile.IsBlocked)
        {
            Heading = "Account blocked";
            Message = "Your account has been blocked. Please contact Aqua Kart support.";
        }
        else if (profile.DealerStatus == "rejected")
        {
            Heading = "Application not approved";
            Message = string.IsNullOrWhiteSpace(profile.RejectionReason)
                ? "Your dealer application was not approved. Please contact Aqua Kart support."
                : $"Your dealer application was not approved. Reason: {profile.RejectionReason}";
        }
        else
        {
            Heading = "Waiting for approval";
            Message = "Your dealer account was created. You can use it after an admin approves it.";
        }
    }

    [RelayCommand]
    private Task CheckAgainAsync() => RunAsync(_flow.OpenSignedInAsync);

    [RelayCommand]
    private Task SignOutAsync() => RunAsync(_flow.SignOutAsync);
}
