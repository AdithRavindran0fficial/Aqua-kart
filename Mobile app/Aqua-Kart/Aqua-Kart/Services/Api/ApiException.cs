using System.Net;

namespace Aqua_Kart.Services.Api;

public enum ApiErrorKind
{
    Network,
    Timeout,
    Unauthorized,
    Forbidden,
    NotFound,
    Validation,
    Server,
    Unknown
}

public sealed class ApiException : Exception
{
    public ApiException(ApiErrorKind kind, string message, HttpStatusCode? statusCode = null, Exception? inner = null)
        : base(message, inner)
    {
        Kind = kind;
        StatusCode = statusCode;
    }

    public ApiErrorKind Kind { get; }
    public HttpStatusCode? StatusCode { get; }
}
