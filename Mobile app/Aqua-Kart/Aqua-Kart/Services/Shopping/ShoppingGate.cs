using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Auth;

namespace Aqua_Kart.Services.Shopping;

public sealed class ShoppingGate : IShoppingGate
{
    private readonly IAuthService _auth;
    private readonly INavigationService _navigation;

    public ShoppingGate(IAuthService auth, INavigationService navigation)
    {
        _auth = auth;
        _navigation = navigation;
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

        // The cart is the next feature
        await page.DisplayAlertAsync(
            "Cart coming soon",
            $"{product.Name} cannot be added yet. The cart is the next feature we are building.",
            "OK");
    }
}
