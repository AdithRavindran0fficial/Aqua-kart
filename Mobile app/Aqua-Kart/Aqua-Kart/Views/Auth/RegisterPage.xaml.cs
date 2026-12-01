using Aqua_Kart.ViewModels.Auth;

namespace Aqua_Kart.Views.Auth;

public partial class RegisterPage : ContentPage
{
    private readonly RegisterViewModel _viewModel;

    public RegisterPage(RegisterViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = _viewModel = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        _viewModel.Refresh();
    }

    // Shows or hides both password fields together
    private void OnTogglePasswords(object? sender, EventArgs e)
    {
        var hide = !PasswordEntry.IsPassword;
        PasswordEntry.IsPassword = ConfirmPasswordEntry.IsPassword = hide;

        if (sender is Button button)
            button.Text = hide ? "Show" : "Hide";
    }
}
