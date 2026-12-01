using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Shared;

public partial class AccountStatusPage : ContentPage
{
    public AccountStatusPage(AccountStatusViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
