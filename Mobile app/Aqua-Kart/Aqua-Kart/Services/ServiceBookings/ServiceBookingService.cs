using Aqua_Kart.Models;
using Aqua_Kart.Services.Api;

namespace Aqua_Kart.Services.ServiceBookings;

public interface IServiceBookingService
{
    Task<List<ServiceBooking>> ListAsync();
    Task CreateAsync(string serviceType, string productName, string description, ShippingAddress address, DateTime preferredDate);
    Task CancelAsync(string bookingId);
}

public sealed class ServiceBookingService : IServiceBookingService
{
    private const string Path = "api/mobile/service-bookings";

    private readonly IApiClient _api;

    public ServiceBookingService(IApiClient api) => _api = api;

    public async Task<List<ServiceBooking>> ListAsync()
        => (await _api.GetAsync<ServiceBookingListResponse>(Path))?.Bookings ?? [];

    // The server sets the status, the user and the dates of creation. Only these fields are sent.
    public Task CreateAsync(string serviceType, string productName, string description, ShippingAddress address, DateTime preferredDate)
        => _api.PostAsync(Path, new
        {
            serviceType,
            productName,
            description,
            address = new { address.Address, address.City, address.State, address.PostalCode },
            preferredDate = preferredDate.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture),
        });

    public Task CancelAsync(string bookingId)
        => _api.PostAsync($"{Path}/{Uri.EscapeDataString(bookingId)}/cancel", new { });
}
