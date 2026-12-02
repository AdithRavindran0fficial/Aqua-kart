using Aqua_Kart.Navigation;
using Aqua_Kart.Views.Shared;

namespace Aqua_Kart.Views.Customer;

/// <summary>Used by visitors who are only browsing, and by customers.</summary>
public partial class CustomerShell : Shell
{
    public CustomerShell()
    {
        InitializeComponent();
        Routing.RegisterRoute(Routes.Orders, typeof(OrdersPage));
        Routing.RegisterRoute(Routes.Notifications, typeof(NotificationsPage));
        Routing.RegisterRoute(Routes.ServiceBookings, typeof(ServiceBookingsPage));
        Routing.RegisterRoute(Routes.BookService, typeof(BookServicePage));
        Routing.RegisterRoute(Routes.OrderDetails, typeof(OrderDetailsPage));
        Routing.RegisterRoute(Routes.ProductDetails, typeof(ProductDetailsPage));
        Routing.RegisterRoute(Routes.Checkout, typeof(CheckoutPage));
    }
}
