using Android.App;
using Android.Content;
using Plugin.Firebase.CloudMessaging;

namespace Aqua_Kart;

public static class NotificationSetup
{
    // Also used in AndroidManifest.xml as the default channel
    private const string ChannelId = "aqua_kart_general";

    /// <summary>Android 8 and later show notifications only through a channel.</summary>
    public static void CreateChannel(Context context)
    {
        // Icon for messages that arrive while the app is open. The manifest sets the
        // same icon for messages that arrive while it is closed.
        FirebaseCloudMessagingImplementation.SmallIconRef = Resource.Drawable.ic_stat_aquakart;

        if (!OperatingSystem.IsAndroidVersionAtLeast(26))
            return;

        var manager = (NotificationManager?)context.GetSystemService(Context.NotificationService);
        manager?.CreateNotificationChannel(
            new NotificationChannel(ChannelId, "Aqua Kart updates", NotificationImportance.High));

        // Used for messages that arrive while the app is open
        FirebaseCloudMessagingImplementation.ChannelId = ChannelId;
    }
}
