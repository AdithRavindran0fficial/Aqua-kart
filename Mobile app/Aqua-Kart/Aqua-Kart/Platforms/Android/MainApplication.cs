using Android.App;
using Android.Runtime;

namespace Aqua_Kart
{
    // Debug builds may call the local development server over plain HTTP.
    // Release builds allow HTTPS only.
#if DEBUG
    [Application(UsesCleartextTraffic = true)]
#else
    [Application]
#endif
    public class MainApplication : MauiApplication
    {
        public MainApplication(IntPtr handle, JniHandleOwnership ownership)
            : base(handle, ownership)
        {
        }

        protected override MauiApp CreateMauiApp() => MauiProgram.CreateMauiApp();
    }
}
