using Aqua_Kart.ViewModels.Shared;

namespace Aqua_Kart.Views.Shared;

public partial class BookServicePage : ContentPage
{
    public BookServicePage(BookServiceViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
