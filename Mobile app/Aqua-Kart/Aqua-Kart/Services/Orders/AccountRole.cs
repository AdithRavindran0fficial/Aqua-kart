using Aqua_Kart.Models;
using Aqua_Kart.Services.Account;

namespace Aqua_Kart.Services.Orders;

/// <summary>Picks the customer or dealer order endpoints from the signed-in profile.</summary>
public interface IAccountRole
{
    Task<string> OrderBaseAsync();
}

public sealed class AccountRole : IAccountRole
{
    private readonly IAccountService _account;

    public AccountRole(IAccountService account) => _account = account;

    public async Task<string> OrderBaseAsync()
    {
        var profile = await _account.GetProfileAsync();

        return profile?.Role == UserRoles.Dealer ? "api/dealer/orders" : "api/customer/orders";
    }
}
