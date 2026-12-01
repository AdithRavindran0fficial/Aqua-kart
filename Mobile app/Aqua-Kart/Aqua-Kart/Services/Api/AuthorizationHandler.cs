using System.Net;
using System.Net.Http.Headers;

namespace Aqua_Kart.Services.Api;

/// <summary>Adds the Bearer token and retries once with a refreshed token on 401.</summary>
public sealed class AuthorizationHandler : DelegatingHandler
{
    private readonly IAccessTokenProvider _tokenProvider;

    public AuthorizationHandler(IAccessTokenProvider tokenProvider) => _tokenProvider = tokenProvider;

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var token = await _tokenProvider.GetIdTokenAsync(false, cancellationToken).ConfigureAwait(false);
        if (string.IsNullOrEmpty(token))
            return await base.SendAsync(request, cancellationToken).ConfigureAwait(false);

        HttpRequestMessage? retry = await CloneAsync(request, cancellationToken).ConfigureAwait(false);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var response = await base.SendAsync(request, cancellationToken).ConfigureAwait(false);

        if (response.StatusCode != HttpStatusCode.Unauthorized)
        {
            retry.Dispose();
            return response;
        }

        var refreshed = await _tokenProvider.GetIdTokenAsync(true, cancellationToken).ConfigureAwait(false);
        if (string.IsNullOrEmpty(refreshed))
        {
            retry.Dispose();
            return response;
        }

        response.Dispose();
        retry.Headers.Authorization = new AuthenticationHeaderValue("Bearer", refreshed);
        return await base.SendAsync(retry, cancellationToken).ConfigureAwait(false);
    }

    private static async Task<HttpRequestMessage> CloneAsync(HttpRequestMessage request, CancellationToken ct)
    {
        var clone = new HttpRequestMessage(request.Method, request.RequestUri) { Version = request.Version };
        foreach (var header in request.Headers)
            clone.Headers.TryAddWithoutValidation(header.Key, header.Value);

        if (request.Content is not null)
        {
            var bytes = await request.Content.ReadAsByteArrayAsync(ct).ConfigureAwait(false);
            var content = new ByteArrayContent(bytes);
            foreach (var header in request.Content.Headers)
                content.Headers.TryAddWithoutValidation(header.Key, header.Value);
            clone.Content = content;
        }

        return clone;
    }
}
