using Aqua_Kart.Models;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Shopping;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace Aqua_Kart.ViewModels.Shared;

/// <summary>One product in full. The product is passed in from the list, so nothing is loaded again.</summary>
public sealed partial class ProductDetailsViewModel : BaseViewModel, IQueryAttributable
{
    private readonly IShoppingGate _gate;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasProduct))]
    private Product? _product;

    public ProductDetailsViewModel(IShoppingGate gate) => _gate = gate;

    public bool HasProduct => Product is not null;

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (query.TryGetValue(Routes.ProductParameter, out var value) && value is Product product)
            Product = product;
    }

    // Visitors are asked to sign in, and the cart rules are the same as on the lists
    [RelayCommand]
    private async Task AddToCartAsync()
    {
        if (Product is not null)
            await _gate.AddToCartAsync(Product);
    }
}
