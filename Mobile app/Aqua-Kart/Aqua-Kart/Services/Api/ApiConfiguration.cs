namespace Aqua_Kart.Services.Api;

/// <summary>Central API configuration. Change the URLs here only.</summary>
public sealed class ApiConfiguration
{
    // Android emulator reaches the host machine via 10.0.2.2. Use your LAN IP for a real device.
    private const string DevelopmentBaseUrl = "http://10.0.2.2:3000/";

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
