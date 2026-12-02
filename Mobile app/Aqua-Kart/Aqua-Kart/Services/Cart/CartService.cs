using Aqua_Kart.Models;
using Aqua_Kart.Services.Api;

namespace Aqua_Kart.Services.Cart;

public sealed class CartService : ICartService
{
    private readonly IApiClient _api;

    public CartService(IApiClient api) => _api = api;

    public async Task<Models.Cart> GetAsync()
        => await _api.GetAsync<Models.Cart>("api/cart") ?? new Models.Cart();

    public async Task AddAsync(Product product)
    {
        var cart = await GetAsync();
        var current = cart.Items.FirstOrDefault(item => item.ProductId == product.Id)?.Quantity ?? 0;

        if (current >= CartItem.MaxQuantity)
            throw new ApiException(ApiErrorKind.Validation, $"You can add at most {CartItem.MaxQuantity} of {product.Name}.");

        await SetQuantityAsync(product.Id, current + 1);
    }

    // The server sets the quantity, so repeating a request never adds twice
    public Task SetQuantityAsync(string productId, int quantity)
        => _api.PostAsync("api/cart/items", new { productId, quantity });

    public Task RemoveAsync(string productId)
        => _api.DeleteAsync($"api/cart/items/{Uri.EscapeDataString(productId)}");

    public Task ClearAsync() => _api.DeleteAsync("api/cart");
}
