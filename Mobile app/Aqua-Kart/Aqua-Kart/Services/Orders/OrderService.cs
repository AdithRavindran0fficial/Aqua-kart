using Aqua_Kart.Models;
using Aqua_Kart.Services.Api;
using Aqua_Kart.Services.Auth;

namespace Aqua_Kart.Services.Orders;

public interface IOrderService
{
    /// <summary>Places an order from the server cart. The same key is reused when retrying the same attempt.</summary>
    Task<PlaceOrderResult> PlaceAsync(ShippingAddress address, string idempotencyKey);
    Task<List<OrderSummary>> ListAsync();
    Task<OrderDetails> GetAsync(string orderId);
    Task CancelAsync(string orderId, string reason);
}

public sealed class OrderService : IOrderService
{
    private readonly IApiClient _api;
    private readonly IAccountRole _role;

    public OrderService(IApiClient api, IAccountRole role)
    {
        _api = api;
        _role = role;
    }

    public async Task<PlaceOrderResult> PlaceAsync(ShippingAddress address, string idempotencyKey)
        => await _api.PostWithKeyAsync<object, PlaceOrderResult>(
               $"{await _role.OrderBaseAsync()}",
               new { shippingAddress = address, paymentMethod = "cod" },
               idempotencyKey)
           ?? throw new ApiException(ApiErrorKind.Unknown, "The server returned an unexpected response.");

    public async Task<List<OrderSummary>> ListAsync()
        => (await _api.GetAsync<OrderListResponse>($"{await _role.OrderBaseAsync()}?limit=50"))?.Orders ?? [];

    public async Task<OrderDetails> GetAsync(string orderId)
        => await _api.GetAsync<OrderDetails>($"{await _role.OrderBaseAsync()}/{Uri.EscapeDataString(orderId)}")
           ?? throw new ApiException(ApiErrorKind.Unknown, "The server returned an unexpected response.");

    public async Task CancelAsync(string orderId, string reason)
        => await _api.PostAsync($"{await _role.OrderBaseAsync()}/{Uri.EscapeDataString(orderId)}/cancel", new { reason });
}
