#if ANDROID
using Aqua_Kart.Services.Api;
using Aqua_Kart.Services.Auth;
using Plugin.Firebase.CloudMessaging;
using Plugin.Firebase.CloudMessaging.EventArgs;

namespace Aqua_Kart.Services.Notifications;

public sealed class PushNotificationService : IPushNotificationService
{
    // The token saved on the server, remembered so that it can be removed at sign-out
    private const string TokenKey = "push_token";
    private static readonly TimeSpan SignOutWait = TimeSpan.FromSeconds(5);

    private readonly IServiceProvider _services;
    private readonly IAuthService _auth;
    private bool _isListening;

    public PushNotificationService(IServiceProvider services, IAuthService auth)
    {
        _services = services;
        _auth = auth;
    }

    public async Task RegisterAsync()
    {
        try
        {
            // Android 13 and later show a permission question
            var permission = await MainThread.InvokeOnMainThreadAsync(
                () => Permissions.RequestAsync<Permissions.PostNotifications>());

            if (permission != PermissionStatus.Granted)
                return;

            var messaging = CrossFirebaseCloudMessaging.Current;
            await messaging.CheckIfValidAsync();

            // Firebase can replace the token while the app is installed
            if (!_isListening)
            {
                messaging.TokenChanged += OnTokenChanged;
                _isListening = true;
            }

            await SaveAsync(await messaging.GetTokenAsync());
        }
        catch (Exception ex)
        {
            // Tried again the next time the app starts
            System.Diagnostics.Debug.WriteLine($"Push registration failed: {ex.Message}");
        }
    }

    public async Task UnregisterAsync()
    {
        var token = Preferences.Default.Get(TokenKey, string.Empty);

        if (token.Length == 0)
            return;

        try
        {
            // Sign-out must not hang when there is no connection
            using var timeout = new CancellationTokenSource(SignOutWait);
            await Api.PostAsync("api/mobile/device-tokens/remove", new { token }, timeout.Token);
        }
        catch (Exception ex)
        {
            // The server also moves the token when another account uses this device
            System.Diagnostics.Debug.WriteLine($"Push removal failed: {ex.Message}");
        }

        Preferences.Default.Remove(TokenKey);
    }

    // A new client is requested each time, as recommended for HttpClient
    private IApiClient Api => _services.GetRequiredService<IApiClient>();

    private async void OnTokenChanged(object? sender, FCMTokenChangedEventArgs e)
    {
        try
        {
            await SaveAsync(e.Token);
        }
        catch (Exception ex)
        {
            System.Diagnostics.Debug.WriteLine($"Push token update failed: {ex.Message}");
        }
    }

    private async Task SaveAsync(string? token)
    {
        if (string.IsNullOrEmpty(token) || !_auth.IsSignedIn)
            return;

        await Api.PostAsync("api/mobile/device-tokens", new { token, platform = "android" });
        Preferences.Default.Set(TokenKey, token);
    }
}
#endif
