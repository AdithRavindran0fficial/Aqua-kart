using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Api;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.Services.Cart;

namespace Aqua_Kart.Services.Shopping;

public sealed class ShoppingGate : IShoppingGate
{
    private readonly IAuthService _auth;
    private readonly INavigationService _navigation;
    private readonly ICartService _cart;

    public ShoppingGate(IAuthService auth, INavigationService navigation, ICartService cart)
    {
        _auth = auth;
        _navigation = navigation;
        _cart = cart;
    }

    public async Task AddToCartAsync(Product product)
    {
        var page = Shell.Current?.CurrentPage;

        if (page is null)
            return;

        // Visitors can browse, but must sign in to buy
        if (!_auth.IsSignedIn)
        {
            var signIn = await page.DisplayAlertAsync(
                "Sign in to continue",
                "Please sign in or create an account to add items to your cart.",
                "Sign in",
                "Not now");

            if (signIn)
                await _navigation.GoToAsync(Routes.SignIn);

            return;
        }

        if (!product.InStock)
        {
            await page.DisplayAlertAsync("Out of stock", $"{product.Name} is out of stock right now.", "OK");
            return;
        }

        string message;

        try
        {
            await _cart.AddAsync(product);
            message = $"{product.Name} was added to your cart.";
        }
        catch (ApiException ex)
        {
            message = ex.Message;
        }

        await page.DisplayAlertAsync("Cart", message, "OK");
    }
}
