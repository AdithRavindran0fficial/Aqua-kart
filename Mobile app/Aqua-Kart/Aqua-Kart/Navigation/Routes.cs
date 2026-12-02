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

    /// <summary>The sign-in page opened over the shopping screens, so a visitor can go back to browsing.</summary>
    public const string SignIn = "sign-in";

    // The tabs of the customer and dealer shells
    public const string Home = "home";
    public const string Shop = "shop";
    public const string Cart = "cart";
    public const string Profile = "profile";
    public const string Orders = "orders";
    public const string Notifications = "notifications";
    public const string Checkout = "checkout";
    public const string ServiceBookings = "service-bookings";
    public const string BookService = "book-service";
    public const string OrderDetails = "order-details";
    public const string ProductDetails = "product-details";

    /// <summary>Navigation parameter that carries a UserProfile.</summary>
    public const string ProfileParameter = "profile";

    /// <summary>Navigation parameters for the details pages: an order ID, or a Product.</summary>
    public const string OrderIdParameter = "orderId";
    public const string ProductParameter = "product";

    /// <summary>Navigation parameters that open the Shop tab with a search or a category.</summary>
    public const string QueryParameter = "query";
    public const string CategoryParameter = "categoryId";
}
