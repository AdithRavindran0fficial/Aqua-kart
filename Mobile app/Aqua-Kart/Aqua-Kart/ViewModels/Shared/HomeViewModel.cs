using Aqua_Kart.Navigation;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>Used by the customer and dealer home pages.</summary>
public sealed partial class HomeViewModel : BaseViewModel
{
    private readonly IAppFlow _flow;

    public HomeViewModel(IAppFlow flow) => _flow = flow;

    [RelayCommand]
    private Task SignOutAsync() => RunAsync(_flow.SignOutAsync);
}
