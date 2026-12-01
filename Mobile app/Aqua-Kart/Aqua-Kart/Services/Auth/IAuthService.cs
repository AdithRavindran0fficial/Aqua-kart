namespace Aqua_Kart.Services.Auth;

/// <summary>Sign-in with Firebase Authentication. Throws <see cref="AuthException"/> on failure.</summary>
public interface IAuthService
{
    bool IsSignedIn { get; }

    Task SignInAsync(string email, string password);

    /// <summary>Creates the account and signs the user in.</summary>
    Task CreateAccountAsync(string email, string password);

    Task SendPasswordResetAsync(string email);

    Task SignOutAsync();
}

/// <summary>A sign-in problem with a message that can be shown to the user.</summary>
public sealed class AuthException : Exception
{
    public AuthException(string message, Exception? inner = null) : base(message, inner)
    {
    }
}
