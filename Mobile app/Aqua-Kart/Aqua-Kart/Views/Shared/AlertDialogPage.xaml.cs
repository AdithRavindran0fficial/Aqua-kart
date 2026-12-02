using Aqua_Kart.Services.Dialogs;

namespace Aqua_Kart.Views.Shared;

public partial class AlertDialogPage : ContentPage
{
    private readonly TaskCompletionSource<bool> _result = new();
    private readonly bool _dismissible;
    private bool _closing;

    public AlertDialogPage(string title, string message, DialogKind kind, string accept, string? cancel)
    {
        InitializeComponent();

        TitleLabel.Text = title;
        MessageLabel.Text = message;
        AcceptButton.Text = accept;
        CancelButton.Text = cancel ?? string.Empty;
        CancelButton.IsVisible = cancel is not null;
        _dismissible = true;

        if (cancel is null)
        {
            Grid.SetColumn(AcceptButton, 0);
            Grid.SetColumnSpan(AcceptButton, 2);
        }

        var (icon, color) = kind switch
        {
            DialogKind.Success => ("\u2713", Color.FromArgb("#2E7D32")),
            DialogKind.Warning => ("!", Color.FromArgb("#ED6C02")),
            DialogKind.Error => ("\u2715", Color.FromArgb("#D32F2F")),
            DialogKind.Question => ("?", Color.FromArgb("#0288D1")),
            _ => ("i", Color.FromArgb("#0288D1"))
        };

        IconLabel.Text = icon;
        IconBadge.BackgroundColor = color;
        AcceptButton.BackgroundColor = color;
    }

    public Task<bool> Result => _result.Task;

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        await Task.WhenAll(Card.FadeToAsync(1, 180), Card.ScaleToAsync(1, 180, Easing.CubicOut));
    }

    protected override bool OnBackButtonPressed()
    {
        _ = CloseAsync(false);
        return true;
    }

    private void OnAcceptClicked(object? sender, EventArgs e) => _ = CloseAsync(true);

    private void OnCancelClicked(object? sender, EventArgs e) => _ = CloseAsync(false);

    private void OnBackdropTapped(object? sender, TappedEventArgs e)
    {
        if (_dismissible && CancelButton.IsVisible)
            _ = CloseAsync(false);
    }

    private void OnCardTapped(object? sender, TappedEventArgs e)
    {
    }

    private async Task CloseAsync(bool value)
    {
        if (_closing)
            return;

        _closing = true;
        await Task.WhenAll(Card.FadeToAsync(0, 120), Card.ScaleToAsync(0.9, 120));

        if (Navigation.ModalStack.Contains(this))
            await Navigation.PopModalAsync(false);

        _result.TrySetResult(value);
    }
}
