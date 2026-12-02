using System.Globalization;

namespace Aqua_Kart.Models;

public sealed class Product
{
    private static readonly CultureInfo India = CultureInfo.GetCultureInfo("en-IN");

    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public decimal RetailPrice { get; set; }

    /// <summary>Sent by the server to approved dealers only.</summary>
    public decimal? WholesalePrice { get; set; }

    public bool InStock { get; set; }

    /// <summary>Chosen to appear on the home page.</summary>
    public bool IsFeatured { get; set; }

    public string CategoryId { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;

    // Text for the screen
    public string Emoji => CategoryStyle.EmojiFor(CategoryName);
    public bool HasImage => !string.IsNullOrWhiteSpace(ImageUrl);
    public bool IsOutOfStock => !InStock;
    public bool HasWholesalePrice => WholesalePrice is not null;
    public string RetailPriceText => HasWholesalePrice ? $"Retail {Format(RetailPrice)}" : Format(RetailPrice);
    public string WholesalePriceText => WholesalePrice is { } price ? $"Dealer {Format(price)}" : string.Empty;

    private static string Format(decimal amount) => "₹" + amount.ToString("#,##0.##", India);
}
