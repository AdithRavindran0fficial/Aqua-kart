namespace Aqua_Kart.Models;

/// <summary>The signed-in user's profile, as returned by the server.</summary>
public sealed class UserProfile
{
    public string Uid { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;

    /// <summary>"customer" or "dealer".</summary>
    public string Role { get; set; } = string.Empty;

    public bool IsBlocked { get; set; }

    // Dealers only
    public string BusinessName { get; set; } = string.Empty;
    public string BusinessAddress { get; set; } = string.Empty;

    /// <summary>"pending", "approved" or "rejected". Empty for customers.</summary>
    public string DealerStatus { get; set; } = string.Empty;

    public string RejectionReason { get; set; } = string.Empty;
}

public static class UserRoles
{
    public const string Customer = "customer";
    public const string Dealer = "dealer";
}
