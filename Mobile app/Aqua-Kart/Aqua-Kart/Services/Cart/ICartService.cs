using Aqua_Kart.Models;

namespace Aqua_Kart.Services.Cart;

/// <summary>The shopping cart, kept on the server. Prices and stock are checked there.</summary>
public interface ICartService
{
    Task<Models.Cart> GetAsync();

    /// <summary>Adds one of the product. Throws <see cref="Api.ApiException"/> with a message to show.</summary>
    Task AddAsync(Product product);

    Task SetQuantityAsync(string productId, int quantity);
    Task RemoveAsync(string productId);
    Task ClearAsync();
}
