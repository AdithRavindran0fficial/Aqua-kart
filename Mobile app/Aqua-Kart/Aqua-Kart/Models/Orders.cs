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
    public string StatusText => OrderStatus.Length > 0 ? char.ToUpperInvariant(OrderStatus[0]) + OrderStatus[1..] : string.Empty;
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
