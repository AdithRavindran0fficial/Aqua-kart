#if ANDROID
using Aqua_Kart.Services.Api;
using Plugin.Firebase.Auth;

namespace Aqua_Kart.Services.Auth;

/// <summary>Supplies the signed-in user's Firebase ID token to the API client.</summary>
public sealed class FirebaseAccessTokenProvider : IAccessTokenProvider
{
    public async Task<string?> GetIdTokenAsync(bool forceRefresh, CancellationToken cancellationToken = default)
    {
        var user = CrossFirebaseAuth.Current.CurrentUser;

        // Nobody is signed in, so the request is sent without a token
        if (user is null)
            return null;

        try
        {
            // Firebase keeps the token and refreshes it when it has expired
            var result = await user.GetIdTokenResultAsync(forceRefresh)
                .WaitAsync(cancellationToken)
                .ConfigureAwait(false);

            return result.Token;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // ApiClient reports this as a connection problem
            throw new HttpRequestException("Could not get the sign-in token.", ex);
        }
    }
}
#endif
