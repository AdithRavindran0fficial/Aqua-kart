using Aqua_Kart.ViewModels.Auth;

namespace Aqua_Kart.Views.Auth;

public partial class LoginPage : ContentPage
{
    public LoginPage(LoginViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    private void OnTogglePassword(object? sender, EventArgs e)
    {
        PasswordEntry.IsPassword = !PasswordEntry.IsPassword;

        if (sender is Button button)
            button.Text = PasswordEntry.IsPassword ? "Show" : "Hide";
    }
}
