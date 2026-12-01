using Aqua_Kart.Models;

namespace Aqua_Kart.Services.Account;

public interface IAccountService
{
    /// <summary>Returns the signed-in user's profile, or null if registration is not finished.</summary>
    Task<UserProfile?> GetProfileAsync();

    Task RegisterAsync(Registration registration);
}
