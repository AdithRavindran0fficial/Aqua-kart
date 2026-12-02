using Aqua_Kart.Navigation;

namespace Aqua_Kart.Controls;

/// <summary>Asks a visitor to sign in. Used where an account is needed.</summary>
public partial class GuestPromptView : ContentView
{
    public static readonly BindableProperty HeadingProperty = BindableProperty.Create(
        nameof(Heading), typeof(string), typeof(GuestPromptView), string.Empty,
        propertyChanged: (view, _, value) => ((GuestPromptView)view).TitleLabel.Text = (string)value);

    public static readonly BindableProperty MessageProperty = BindableProperty.Create(
        nameof(Message), typeof(string), typeof(GuestPromptView), string.Empty,
        propertyChanged: (view, _, value) => ((GuestPromptView)view).MessageLabel.Text = (string)value);

    public GuestPromptView() => InitializeComponent();

    public string Heading
    {
        get => (string)GetValue(HeadingProperty);
        set => SetValue(HeadingProperty, value);
    }

    public string Message
    {
        get => (string)GetValue(MessageProperty);
        set => SetValue(MessageProperty, value);
    }

    private async void OnSignIn(object? sender, EventArgs e)
        => await Shell.Current.GoToAsync(Routes.SignIn);

    private async void OnCreateAccount(object? sender, EventArgs e)
        => await Shell.Current.GoToAsync(Routes.Register);
}
