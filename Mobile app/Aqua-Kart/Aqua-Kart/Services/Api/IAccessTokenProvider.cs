namespace Aqua_Kart.Services.Api;

/// <summary>Supplies the Firebase ID token. Implemented by the authentication service in Phase 2.</summary>
public interface IAccessTokenProvider
{
    Task<string?> GetIdTokenAsync(bool forceRefresh, CancellationToken cancellationToken = default);
}

/// <summary>Default provider used until authentication is implemented; sends no token.</summary>
public sealed class AnonymousAccessTokenProvider : IAccessTokenProvider
{
    public Task<string?> GetIdTokenAsync(bool forceRefresh, CancellationToken cancellationToken = default)
        => Task.FromResult<string?>(null);
}
