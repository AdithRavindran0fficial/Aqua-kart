using Aqua_Kart.ViewModels.Auth;

namespace Aqua_Kart.Views.Auth;

public partial class LoginPage : ContentPage
{
    public LoginPage(LoginViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        // Opened over another page: let the user go back to browsing
        BackButton.IsVisible = Navigation.NavigationStack.Count > 1;
    }

    private async void OnBack(object? sender, EventArgs e) => await Shell.Current.GoToAsync("..");

    private void OnTogglePassword(
object? sender, EventArgs e)
    {
        PasswordEntry.IsPassword = !PasswordEntry.IsPassword;

        if (sender is Button button)
            button.Text = PasswordEntry.IsPassword ? "Show" : "Hide";
    }
}
