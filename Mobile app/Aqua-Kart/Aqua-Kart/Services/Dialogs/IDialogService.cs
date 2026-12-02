namespace Aqua_Kart.Services.Dialogs;

public enum DialogKind
{
    Info,
    Success,
    Warning,
    Error,
    Question
}

public interface IDialogService
{
    Task ShowAsync(string title, string message, DialogKind kind = DialogKind.Info, string okText = "OK");

    Task<bool> ConfirmAsync(string title, string message, string acceptText = "Yes", string cancelText = "Cancel", DialogKind kind = DialogKind.Question);
}
