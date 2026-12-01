namespace Aqua_Kart.Services.Notifications;

/// <summary>Connects this device to push notifications. Problems never stop sign-in or sign-out.</summary>
public interface IPushNotificationService
{
    /// <summary>Asks permission and saves this device's token for the signed-in user.</summary>
    Task RegisterAsync();

    /// <summary>Stops notifications to this device. Call before signing out.</summary>
    Task UnregisterAsync();
}
