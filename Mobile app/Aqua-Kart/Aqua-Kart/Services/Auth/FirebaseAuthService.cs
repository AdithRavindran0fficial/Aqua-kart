#if ANDROID
using Plugin.Firebase.Auth;
using Plugin.Firebase.Core.Exceptions;

namespace Aqua_Kart.Services.Auth;

public sealed class FirebaseAuthService : IAuthService
{
    // Read when used, because Firebase starts after the services are created
    private static IFirebaseAuth Auth => CrossFirebaseAuth.Current;

    public bool IsSignedIn => Auth.CurrentUser is not null;

    // createsUserAutomatically is false so that a mistyped email cannot create a new account
    public Task SignInAsync(string email, string password)
        => RunAsync(
            () => Auth.SignInWithEmailAndPasswordAsync(email, password, createsUserAutomatically: false),
            "Wrong email or password.");

    public Task CreateAccountAsync(string email, string password)
        => RunAsync(
            () => Auth.CreateUserAsync(email, password),
            "Enter a valid email address.");

    public Task SendPasswordResetAsync(string email)
        => RunAsync(
            () => Auth.SendPasswordResetEmailAsync(email),
            "Enter a valid email address.");

    public Task SignOutAsync() => Auth.SignOutAsync();

    // Turns Firebase errors into simple messages
    private static async Task RunAsync(Func<Task> operation, string invalidDetailsMessage)
    {
        try
        {
            await operation();
        }
        catch (CrossPlatformFirebaseAuthException ex)
        {
            System.Diagnostics.Debug.WriteLine(ex);

            var message = FirebaseAuthErrorClassifier.TryClassify(ex) switch
            {
                FirebaseAuthFailure.InvalidCredentials or FirebaseAuthFailure.UserNotFound => invalidDetailsMessage,
                FirebaseAuthFailure.UserCollision => "An account with this email already exists. Please sign in.",
                FirebaseAuthFailure.WeakPassword => "Choose a stronger password.",
                FirebaseAuthFailure.TooManyRequests => "Too many attempts. Please wait and try again.",
                _ => "Could not complete the request. Check your connection and try again."
            };

            throw new AuthException(message, ex);
        }
        catch (Exception ex)
        {
            System.Diagnostics.Debug.WriteLine(ex);
            throw new AuthException("Could not complete the request. Check your connection and try again.", ex);
        }
    }
}
#endif
