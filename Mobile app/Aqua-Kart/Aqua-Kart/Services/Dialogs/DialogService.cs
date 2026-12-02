using Aqua_Kart.Views.Shared;

namespace Aqua_Kart.Services.Dialogs;

public sealed class DialogService : IDialogService
{
    public Task ShowAsync(string title, string message, DialogKind kind = DialogKind.Info, string okText = "OK")
        => PresentAsync(title, message, kind, okText, null);

    public Task<bool> ConfirmAsync(string title, string message, string acceptText = "Yes", string cancelText = "Cancel", DialogKind kind = DialogKind.Question)
        => PresentAsync(title, message, kind, acceptText, cancelText);

    private static async Task<bool> PresentAsync(string title, string message, DialogKind kind, string accept, string? cancel)
    {
        var navigation = Shell.Current?.Navigation;

        if (navigation is null)
            return false;

        var dialog = new AlertDialogPage(title, message, kind, accept, cancel);
        await navigation.PushModalAsync(dialog, false);
        return await dialog.Result;
    }
}
