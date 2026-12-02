using Aqua_Kart.Services.Auth;
using CommunityToolkit.Mvvm.ComponentModel;

namespace Aqua_Kart.ViewModels.Shared;

public sealed partial class CartViewModel : BaseViewModel
{
    private readonly IAuthService _auth;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsGuest))]
    private bool _isSignedIn;

    public CartViewModel(IAuthService auth) => _auth = auth;

    public bool IsGuest => !IsSignedIn;

    /// <summary>Called each time the page is shown.</summary>
    public void Refresh() => IsSignedIn = _auth.IsSignedIn;
}
