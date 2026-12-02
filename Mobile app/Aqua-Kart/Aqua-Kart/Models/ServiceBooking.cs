using System.Globalization;

namespace Aqua_Kart.Models;

public sealed class ServiceTechnician
{
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
}

/// <summary>One service booking, as returned by GET api/mobile/service-bookings.</summary>
public sealed class ServiceBooking
{
    public string Id { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string PreferredDate { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public ServiceTechnician? AssignedTechnician { get; set; }
    public bool CanCancel { get; set; }
    public string CreatedAt { get; set; } = string.Empty;

    public string Heading => ServiceTypes.LabelFor(ServiceType);
    public string StatusText => Status switch
    {
        "in_progress" => "In progress",
        { Length: > 0 } => char.ToUpperInvariant(Status[0]) + Status[1..],
        _ => string.Empty,
    };

    public bool HasProduct => ProductName.Length > 0;
    public string ProductText => $"Product: {ProductName}";
    public string DateText => "Preferred date: " + FormatDate(PreferredDate);

    public bool HasTechnician => AssignedTechnician is not null;
    public string TechnicianText => AssignedTechnician is null
        ? string.Empty
        : AssignedTechnician.Phone.Length > 0
            ? $"Technician: {AssignedTechnician.Name} ({AssignedTechnician.Phone})"
            : $"Technician: {AssignedTechnician.Name}";

    // The server stores the day at midnight UTC, so it is shown without converting the time zone
    private static string FormatDate(string value)
        => DateTimeOffset.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
            ? date.ToString("d MMM yyyy", CultureInfo.InvariantCulture)
            : string.Empty;
}

public sealed class ServiceBookingListResponse
{
    public List<ServiceBooking> Bookings { get; set; } = [];
}

/// <summary>The values the server accepts for "serviceType", with the text shown on screen.</summary>
public static class ServiceTypes
{
    public static readonly (string Value, string Label)[] All =
    [
        ("installation", "Installation"),
        ("maintenance", "Maintenance"),
        ("repair", "Repair"),
        ("other", "Other"),
    ];

    public static string LabelFor(string value)
        => All.FirstOrDefault(type => type.Value == value).Label ?? "Service";
}
