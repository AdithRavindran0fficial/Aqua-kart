#if !ANDROID
namespace Aqua_Kart.Services.Notifications;

/// <summary>Used on platforms where push notifications are not set up yet.</summary>
public sealed class UnsupportedPushNotificationService : IPushNotificationService
{
    public Task RegisterAsync() => Task.CompletedTask;

    public Task UnregisterAsync() => Task.CompletedTask;
}
#endif
