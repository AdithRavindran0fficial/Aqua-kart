using Aqua_Kart.Models;

namespace Aqua_Kart.Services.Shopping;

/// <summary>Actions that need an account, such as adding to the cart.</summary>
public interface IShoppingGate
{
    Task AddToCartAsync(Product product);
}
