namespace Aqua_Kart.Services.Api;

/// <summary>Single entry point for all backend REST calls. Throws <see cref="ApiException"/> on failure.</summary>
public interface IApiClient
{
    Task<T?> GetAsync<T>(string path, CancellationToken cancellationToken = default);
    Task<TResponse?> PostAsync<TRequest, TResponse>(string path, TRequest body, CancellationToken cancellationToken = default);
    Task PostAsync<TRequest>(string path, TRequest body, CancellationToken cancellationToken = default);
    Task<TResponse?> PostWithKeyAsync<TRequest, TResponse>(string path, TRequest body, string idempotencyKey, CancellationToken cancellationToken = default);
    Task<TResponse?> PutAsync<TRequest, TResponse>(string path, TRequest body, CancellationToken cancellationToken = default);
    Task DeleteAsync(string path, CancellationToken cancellationToken = default);
}
