namespace Aqua_Kart.Navigation;

public enum AppExperience
{
    Startup,
    Customer,
    Dealer
}

/// <summary>Route names for Shell navigation. Register detail routes in the owning shell.</summary>
public static class Routes
{
    public const string Startup = "startup";
    public const string Login = "login";
    public const string Register = "register";
    public const string AccountStatus = "account-status";
    public const string CustomerHome = "customer-home";
    public const string DealerHome = "dealer-home";

    /// <summary>Navigation parameter that carries a UserProfile.</summary>
    public const string ProfileParameter = "profile";
}
