using Aqua_Kart.Services.Api;
using Aqua_Kart.Services.Auth;
using CommunityToolkit.Mvvm.ComponentModel;

namespace Aqua_Kart.ViewModels.Shared;

public abstract partial class BaseViewModel : ObservableObject
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsNotBusy))]
    private bool _isBusy;

    [ObservableProperty]
    private string _title = string.Empty;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasError))]
    private string? _errorMessage;

    public bool IsNotBusy => !IsBusy;
    public bool HasError => !string.IsNullOrEmpty(ErrorMessage);

    /// <summary>Runs an operation with busy/error handling. Returns true on success.</summary>
    protected async Task<bool> RunAsync(Func<Task> operation)
    {
        if (IsBusy)
            return false;

        try
        {
            IsBusy = true;
            ErrorMessage = null;
            await operation();
            return true;
        }
        catch (OperationCanceledException)
        {
            return false;
        }
        catch (AuthException ex)
        {
            ErrorMessage = ex.Message;
            return false;
        }
        catch (ApiException ex)
        {
            ErrorMessage = ex.Message;
            return false;
        }
        catch (Exception ex)
        {
            System.Diagnostics.Debug.WriteLine(ex);
            ErrorMessage = "An unexpected error occurred.";
            return false;
        }
        finally
        {
            IsBusy = false;
        }
    }
}
