using Aqua_Kart.Models;
using Aqua_Kart.Services.Api;

namespace Aqua_Kart.Services.Notifications;

public interface IInboxService
{
    Task<NotificationListResponse> ListAsync();
    Task MarkReadAsync(string id);
    Task MarkAllReadAsync();
}

public sealed class InboxService : IInboxService
{
    private readonly IApiClient _api;

    public InboxService(IApiClient api) => _api = api;

    public async Task<NotificationListResponse> ListAsync()
        => await _api.GetAsync<NotificationListResponse>("api/mobile/notifications?limit=50") ?? new();

    public Task MarkReadAsync(string id)
        => _api.PostAsync($"api/mobile/notifications/{Uri.EscapeDataString(id)}/read", new { });

    public Task MarkAllReadAsync() => _api.PostAsync("api/mobile/notifications/read-all", new { });
}
