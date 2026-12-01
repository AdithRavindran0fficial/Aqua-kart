using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Dealer;

public partial class DealerHomePage : ContentPage
{
    public DealerHomePage(HomeViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
