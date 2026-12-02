using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Shared;

public partial class ProductDetailsPage : ContentPage
{
    public ProductDetailsPage(ProductDetailsViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
