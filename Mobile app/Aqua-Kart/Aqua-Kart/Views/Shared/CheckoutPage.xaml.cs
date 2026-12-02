using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Shared;

public partial class CheckoutPage : ContentPage
{
    public CheckoutPage(CheckoutViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
