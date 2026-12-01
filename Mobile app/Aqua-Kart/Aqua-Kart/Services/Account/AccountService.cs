using Aqua_Kart.Models;
using Aqua_Kart.Services.Api;

namespace Aqua_Kart.Services.Account;

public sealed class AccountService : IAccountService
{
    private readonly IApiClient _api;

    public AccountService(IApiClient api) => _api = api;

    public async Task<UserProfile?> GetProfileAsync()
    {
        try
        {
            return await _api.GetAsync<UserProfile>("api/mobile/me")
                ?? throw new ApiException(ApiErrorKind.Unknown, "The server returned an unexpected response.");
        }
        catch (ApiException ex) when (ex.Kind == ApiErrorKind.NotFound)
        {
            return null;
        }
    }

    public Task RegisterAsync(Registration registration)
        => _api.PostAsync("api/mobile/register", registration);
}
