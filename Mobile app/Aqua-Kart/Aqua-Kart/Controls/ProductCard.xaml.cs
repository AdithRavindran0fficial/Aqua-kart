using Aqua_Kart.Models;

namespace Aqua_Kart.Controls;

/// <summary>A product in a grid or a row. Its BindingContext is the product.</summary>
public partial class ProductCard : ContentView
{
    public ProductCard() => InitializeComponent();

    /// <summary>Raised when the add button is tapped.</summary>
    public event EventHandler<Product>? AddClicked;

    private void OnAddClicked(object? sender, EventArgs e)
    {
        if (BindingContext is Product product)
            AddClicked?.Invoke(this, product);
    }
}
