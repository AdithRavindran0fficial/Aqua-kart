using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Customer;

public partial class CustomerHomePage : ContentPage
{
    public CustomerHomePage(HomeViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
