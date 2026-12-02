namespace Aqua_Kart.Services.Api;

/// <summary>Central API configuration. Change the URLs here only.</summary>
public sealed class ApiConfiguration
{
    // Debug builds use the live server, which works on any device. To use a local
    // server instead: "http://10.0.2.2:3000/" on an emulator, or run
    // "adb reverse tcp:3000 tcp:3000" and use "http://localhost:3000/" on a phone.
    private const string DevelopmentBaseUrl = "https://aqua-kart.vercel.app/";

    // The deployed admin and API server, used by release builds.
    private const string ProductionBaseUrl = "https://aqua-kart.vercel.app/";

    public Uri BaseUrl { get; init; } = new(
#if DEBUG
        DevelopmentBaseUrl
#else
        ProductionBaseUrl
#endif
    );

    public TimeSpan Timeout { get; init; } = TimeSpan.FromSeconds(30);
}
