using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Aqua_Kart.Services.Api;

public sealed class ApiClient : IApiClient
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _http;

    public ApiClient(HttpClient http) => _http = http;

    public Task<T?> GetAsync<T>(string path, CancellationToken cancellationToken = default)
        => SendAsync<T>(new HttpRequestMessage(HttpMethod.Get, path), cancellationToken);

    public Task<TResponse?> PostAsync<TRequest, TResponse>(string path, TRequest body, CancellationToken cancellationToken = default)
        => SendAsync<TResponse>(CreateRequest(HttpMethod.Post, path, body), cancellationToken);

    public Task<TResponse?> PostWithKeyAsync<TRequest, TResponse>(string path, TRequest body, string idempotencyKey, CancellationToken cancellationToken = default)
    {
        var request = CreateRequest(HttpMethod.Post, path, body);
        request.Headers.Add("Idempotency-Key", idempotencyKey);
        return SendAsync<TResponse>(request, cancellationToken);
    }

    public async Task PostAsync<TRequest>(string path, TRequest body, CancellationToken cancellationToken = default)
        => await SendAsync<object>(CreateRequest(HttpMethod.Post, path, body), cancellationToken).ConfigureAwait(false);

    public Task<TResponse?> PutAsync<TRequest, TResponse>(string path, TRequest body, CancellationToken cancellationToken = default)
        => SendAsync<TResponse>(CreateRequest(HttpMethod.Put, path, body), cancellationToken);

    public async Task DeleteAsync(string path, CancellationToken cancellationToken = default)
        => await SendAsync<object>(new HttpRequestMessage(HttpMethod.Delete, path), cancellationToken).ConfigureAwait(false);

    private static HttpRequestMessage CreateRequest<TRequest>(HttpMethod method, string path, TRequest body)
        => new(method, path) { Content = JsonContent.Create(body, options: JsonOptions) };

    private async Task<T?> SendAsync<T>(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        try
        {
            using (request)
            using (var response = await _http.SendAsync(request, cancellationToken).ConfigureAwait(false))
            {
                if (!response.IsSuccessStatusCode)
                    throw await CreateExceptionAsync(response, cancellationToken).ConfigureAwait(false);

                if (response.StatusCode == HttpStatusCode.NoContent || response.Content.Headers.ContentLength == 0)
                    return default;

                try
                {
                    return await response.Content.ReadFromJsonAsync<T>(JsonOptions, cancellationToken).ConfigureAwait(false);
                }
                catch (JsonException ex)
                {
                    throw new ApiException(ApiErrorKind.Unknown, "The server returned an unexpected response.", response.StatusCode, ex);
                }
            }
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            throw new ApiException(ApiErrorKind.Timeout, "The request timed out. Please try again.");
        }
        catch (HttpRequestException ex)
        {
            throw new ApiException(ApiErrorKind.Network, "Unable to reach the server. Check your connection.", null, ex);
        }
    }

    private static async Task<ApiException> CreateExceptionAsync(HttpResponseMessage response, CancellationToken ct)
    {
        string? serverMessage = null;
        try
        {
            var body = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            if (!string.IsNullOrWhiteSpace(body))
            {
                using var doc = JsonDocument.Parse(body);
                if (doc.RootElement.ValueKind == JsonValueKind.Object)
                {
                    foreach (var name in new[] { "error", "message" })
                    {
                        if (doc.RootElement.TryGetProperty(name, out var p) && p.ValueKind == JsonValueKind.String)
                        {
                            serverMessage = p.GetString();
                            break;
                        }
                    }
                }
            }
        }
        catch (JsonException) { }

        var status = response.StatusCode;
        var (kind, fallback) = status switch
        {
            HttpStatusCode.Unauthorized => (ApiErrorKind.Unauthorized, "Your session has expired. Please sign in again."),
            HttpStatusCode.Forbidden => (ApiErrorKind.Forbidden, "You do not have permission to perform this action."),
            HttpStatusCode.NotFound => (ApiErrorKind.NotFound, "The requested item was not found."),
            HttpStatusCode.BadRequest or HttpStatusCode.UnprocessableEntity or HttpStatusCode.Conflict
                => (ApiErrorKind.Validation, "The request was not valid."),
            >= HttpStatusCode.InternalServerError => (ApiErrorKind.Server, "The server encountered an error. Please try again later."),
            _ => (ApiErrorKind.Unknown, "Something went wrong.")
        };

        return new ApiException(kind, string.IsNullOrWhiteSpace(serverMessage) ? fallback : serverMessage, status);
    }
}
