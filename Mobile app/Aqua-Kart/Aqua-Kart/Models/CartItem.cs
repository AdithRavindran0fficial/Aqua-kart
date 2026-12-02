using System.Globalization;

namespace Aqua_Kart.Models;

/// <summary>One line of the cart, as priced by the server.</summary>
public sealed class CartItem
{
    private static readonly CultureInfo India = CultureInfo.GetCultureInfo("en-IN");

    public const int MaxQuantity = 99;

    public string ProductId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
    public int AvailableQuantity { get; set; }

    /// <summary>Empty, or: unavailable, out_of_stock, insufficient_stock.</summary>
    public string Issue { get; set; } = string.Empty;

    public bool HasIssue => Issue.Length > 0;
    public bool HasImage => !string.IsNullOrWhiteSpace(ImageUrl);
    public bool HasNoImage => !HasImage;
    public string DisplayName => Name.Length > 0 ? Name : "Unavailable product";
    public string UnitPriceText => HasIssue && UnitPrice <= 0 ? string.Empty : Format(UnitPrice);
    public string LineTotalText => HasIssue ? string.Empty : Format(LineTotal);

    public string IssueText => Issue switch
    {
        "unavailable" => "No longer available. Please remove it.",
        "out_of_stock" => "Out of stock. Please remove it.",
        "insufficient_stock" => $"Only {AvailableQuantity} left. Please reduce the quantity.",
        _ => string.Empty,
    };

    public static string Format(decimal amount) => "₹" + amount.ToString("#,##0.##", India);
}

/// <summary>The cart returned by GET api/cart.</summary>
public sealed class Cart
{
    public List<CartItem> Items { get; set; } = [];
    public int ItemCount { get; set; }
    public decimal TotalAmount { get; set; }
    public bool CanCheckout { get; set; }
}
