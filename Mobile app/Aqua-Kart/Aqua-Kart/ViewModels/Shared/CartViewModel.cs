using System.Collections.ObjectModel;
using Aqua_Kart.Models;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.Services.Cart;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

public sealed partial class CartViewModel : BaseViewModel
{
    private readonly IAuthService _auth;
    private readonly ICartService _cart;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsGuest))]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    [NotifyPropertyChangedFor(nameof(HasItems))]
    private bool _isSignedIn;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsEmpty))]
    [NotifyPropertyChangedFor(nameof(HasItems))]
    private int _itemCount;

    [ObservableProperty]
    private string _totalText = CartItem.Format(0);

    [ObservableProperty]
    private bool _canCheckout;

    public CartViewModel(IAuthService auth, ICartService cart, Navigation.INavigationService navigation)
    {
        _auth = auth;
        _cart = cart;
        _navigation = navigation;
    }

    private readonly Navigation.INavigationService _navigation;

    [RelayCommand]
    private Task CheckoutAsync() => _navigation.GoToAsync(Navigation.Routes.Checkout);

    public ObservableCollection<CartItem> Items { get; } = [];

    public bool IsGuest => !IsSignedIn;
    public bool IsEmpty => IsSignedIn && ItemCount == 0;
    public bool HasItems => IsSignedIn && ItemCount > 0;

    /// <summary>Called each time the page is shown.</summary>
    [RelayCommand]
    public async Task RefreshAsync()
    {
        IsSignedIn = _auth.IsSignedIn;

        if (!IsSignedIn)
            return;

        await RunAsync(LoadAsync);
    }

    [RelayCommand]
    private Task IncreaseAsync(CartItem item) => ChangeAsync(() => _cart.SetQuantityAsync(item.ProductId, item.Quantity + 1));

    [RelayCommand]
    private Task DecreaseAsync(CartItem item)
        => ChangeAsync(() => item.Quantity <= 1
            ? _cart.RemoveAsync(item.ProductId)
            : _cart.SetQuantityAsync(item.ProductId, item.Quantity - 1));

    [RelayCommand]
    private Task RemoveAsync(CartItem item) => ChangeAsync(() => _cart.RemoveAsync(item.ProductId));

    [RelayCommand]
    private Task ClearAsync() => ChangeAsync(_cart.ClearAsync);

    // Saves the change on the server, then shows the cart as the server now has it
    private async Task ChangeAsync(Func<Task> change)
    {
        if (!await RunAsync(change))
        {
            // The server may have refused, for example because of stock. Show the real cart.
            await ReloadAfterErrorAsync();
            return;
        }

        await RunAsync(LoadAsync);
    }

    private async Task ReloadAfterErrorAsync()
    {
        var message = ErrorMessage;

        if (await RunAsync(LoadAsync))
            ErrorMessage = message;
    }

    private async Task LoadAsync()
    {
        var cart = await _cart.GetAsync();

        Items.Clear();

        foreach (var item in cart.Items)
            Items.Add(item);

        ItemCount = cart.ItemCount;
        CanCheckout = cart.CanCheckout;
        TotalText = CartItem.Format(cart.TotalAmount);
    }
}
