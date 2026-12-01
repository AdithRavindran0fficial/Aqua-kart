#if !ANDROID
namespace Aqua_Kart.Services.Auth;

/// <summary>Used on platforms where Firebase is not set up yet.</summary>
public sealed class UnsupportedAuthService : IAuthService
{
    private const string Message = "Sign-in is available on Android only for now.";

    public bool IsSignedIn => false;

    public Task SignInAsync(string email, string password) => throw new AuthException(Message);

    public Task CreateAccountAsync(string email, string password) => throw new AuthException(Message);

    public Task SendPasswordResetAsync(string email) => throw new AuthException(Message);

    public Task SignOutAsync() => Task.CompletedTask;
}
#endif
