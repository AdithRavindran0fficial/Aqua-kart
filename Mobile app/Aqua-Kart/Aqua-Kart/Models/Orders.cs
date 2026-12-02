using System.Globalization;

namespace Aqua_Kart.Models;

public sealed class ShippingAddress
{
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;

    public string Text => $"{Address}, {City}, {State} {PostalCode}";
}

public sealed class PlaceOrderResult
{
    public string OrderId { get; set; } = string.Empty;
    public string OrderNumber { get; set; } = string.Empty;
}

public sealed class OrderCancellation
{
    public string Reason { get; set; } = string.Empty;
}

public sealed class OrderSummary
{
    public string Id { get; set; } = string.Empty;
    public string OrderNumber { get; set; } = string.Empty;
    public string OrderStatus { get; set; } = string.Empty;
    public string PaymentStatus { get; set; } = string.Empty;
    public decimal? TotalAmount { get; set; }
    public bool CanCancel { get; set; }
    public string CreatedAt { get; set; } = string.Empty;

    public string Heading => OrderNumber.Length > 0 ? OrderNumber : Id;
    public string StatusText => Capitalize(OrderStatus);

    public static string Capitalize(string value)
        => value.Length > 0 ? char.ToUpperInvariant(value[0]) + value[1..] : string.Empty;
    public string TotalText => CartItem.Format(TotalAmount ?? 0);

    public string DateText => DateTimeOffset.TryParse(CreatedAt, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
        ? date.LocalDateTime.ToString("d MMM yyyy, h:mm tt", CultureInfo.InvariantCulture)
        : string.Empty;
}

public sealed class OrderListResponse
{
    public List<OrderSummary> Orders { get; set; } = [];
    public bool HasMore { get; set; }
}

public sealed class AppNotification
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public bool IsUnread => !IsRead;
    public string CreatedAt { get; set; } = string.Empty;

    public string DateText => DateTimeOffset.TryParse(CreatedAt, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
        ? date.LocalDateTime.ToString("d MMM, h:mm tt", CultureInfo.InvariantCulture)
        : string.Empty;
}

public sealed class NotificationListResponse
{
    public List<AppNotification> Notifications { get; set; } = [];
    public int UnreadCount { get; set; }
}

public sealed class OrderLine
{
    public string ProductId { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string ProductImage { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }

    public bool HasImage => !string.IsNullOrWhiteSpace(ProductImage);
    public string QuantityText => $"{Quantity} × {CartItem.Format(UnitPrice)}";
    public string LineTotalText => CartItem.Format(LineTotal);
}

/// <summary>One change of the order status, shown as a timeline.</summary>
public sealed class OrderHistoryEntry
{
    public string Field { get; set; } = string.Empty;
    public string From { get; set; } = string.Empty;
    public string To { get; set; } = string.Empty;
    public string ChangedAt { get; set; } = string.Empty;

    // Payment changes are skipped in the timeline, to keep it simple
    public bool IsOrderStatus => Field == "orderStatus";
    public string Text => OrderSummary.Capitalize(To);

    public string DateText => DateTimeOffset.TryParse(ChangedAt, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
        ? date.LocalDateTime.ToString("d MMM yyyy, h:mm tt", CultureInfo.InvariantCulture)
        : string.Empty;
}

/// <summary>An order with its items, returned by GET api/customer|dealer/orders/{id}.</summary>
public sealed class OrderDetails
{
    public string Id { get; set; } = string.Empty;
    public string OrderNumber { get; set; } = string.Empty;
    public string OrderStatus { get; set; } = string.Empty;
    public string PaymentStatus { get; set; } = string.Empty;
    public string PaymentMethod { get; set; } = string.Empty;
    public decimal? TotalAmount { get; set; }
    public ShippingAddress ShippingAddress { get; set; } = new();
    public bool CanCancel { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
    public List<OrderLine> Items { get; set; } = [];
    public List<OrderHistoryEntry> History { get; set; } = [];

    public string Heading => OrderNumber.Length > 0 ? OrderNumber : Id;
    public string StatusText => OrderSummary.Capitalize(OrderStatus);
    public string PaymentText => $"{(PaymentMethod == "cod" ? "Cash on delivery" : PaymentMethod)} · {OrderSummary.Capitalize(PaymentStatus)}";
    public string TotalText => CartItem.Format(TotalAmount ?? 0);
    public string AddressText => ShippingAddress.Text.Trim(' ', ',');

    public string DateText => DateTimeOffset.TryParse(CreatedAt, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
        ? "Placed on " + date.LocalDateTime.ToString("d MMM yyyy, h:mm tt", CultureInfo.InvariantCulture)
        : string.Empty;

    public IEnumerable<OrderHistoryEntry> Timeline => History.Where(entry => entry.IsOrderStatus);
}
