using Aqua_Kart.Controls;
using Aqua_Kart.Navigation;
using Aqua_Kart.Services.Account;
using Aqua_Kart.Services.Api;
using Aqua_Kart.Services.Auth;
using Aqua_Kart.Services.Cart;
using Aqua_Kart.Services.Catalog;
using Aqua_Kart.Services.Notifications;
using Aqua_Kart.Services.Dialogs;
using Aqua_Kart.Services.Orders;
using Aqua_Kart.Services.ServiceBookings;
using Aqua_Kart.Services.Shopping;
using Aqua_Kart.ViewModels.Catalog;
using Aqua_Kart.ViewModels.Home;
using Aqua_Kart.Views.Cart;
using Aqua_Kart.Views.Catalog;
using Aqua_Kart.Views.Home;
using Aqua_Kart.Views.Profile;
using Aqua_Kart.ViewModels.Auth;
using Aqua_Kart.ViewModels.Shared;
using Aqua_Kart.Views.Auth;
using Aqua_Kart.Views.Shared;
using Aqua_Kart.Views.Customer;
using Aqua_Kart.Views.Dealer;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
#if ANDROID
using Microsoft.Maui.LifecycleEvents;
using Plugin.Firebase.CloudMessaging;
using Plugin.Firebase.Core.Platforms.Android;
#endif

namespace Aqua_Kart
{
    public static class MauiProgram
    {
        public static MauiApp CreateMauiApp()
        {
            var builder = MauiApp.CreateBuilder();
            builder
                .UseMauiApp<App>()
                .ConfigureFonts(fonts =>
                {
                    fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
                    fonts.AddFont("OpenSans-Semibold.ttf", "OpenSansSemibold");
                });

#if DEBUG
    		builder.Logging.AddDebug();
#endif

            InitializeFirebase(builder);
            RemoveFieldUnderlines();
            RegisterServices(builder.Services);

            return builder.Build();
        }

        // Starts Firebase using Platforms/Android/google-services.json
        private static void InitializeFirebase(MauiAppBuilder builder)
        {
#if ANDROID
            builder.ConfigureLifecycleEvents(events =>
                events.AddAndroid(android => android
                    .OnCreate((activity, _) =>
                    {
                        CrossFirebase.Initialize(activity, () => Platform.CurrentActivity!);
                        NotificationSetup.CreateChannel(activity);
                        // Handles a tapped notification that started the app
                        FirebaseCloudMessagingImplementation.OnNewIntent(activity.Intent!);
                    })
                    // Handles a tapped notification while the app is running
                    .OnNewIntent((_, intent) => FirebaseCloudMessagingImplementation.OnNewIntent(intent!))));
#endif
        }

        // Fields inside a rounded box do not need Android's underline
        private static void RemoveFieldUnderlines()
        {
#if ANDROID
            Microsoft.Maui.Handlers.EntryHandler.Mapper.AppendToMapping(nameof(FieldEntry), (handler, view) =>
            {
                if (view is FieldEntry)
                    handler.PlatformView.BackgroundTintList = Android.Content.Res.ColorStateList.ValueOf(Android.Graphics.Color.Transparent);
            });

            Microsoft.Maui.Handlers.EditorHandler.Mapper.AppendToMapping(nameof(FieldEditor), (handler, view) =>
            {
                if (view is FieldEditor)
                    handler.PlatformView.BackgroundTintList = Android.Content.Res.ColorStateList.ValueOf(Android.Graphics.Color.Transparent);
            });
#endif
        }

        private static void RegisterServices(IServiceCollection services)
        {
            // Shells
            // A new startup shell is made after sign-out
            services.AddTransient<AppShell>();
            services.AddTransient<CustomerShell>();
            services.AddTransient<DealerShell>();

            // Navigation
            services.AddSingleton<INavigationService, ShellNavigationService>();
            // Used by checkout, orders and service bookings for confirm and success dialogs
            services.AddSingleton<IDialogService, DialogService>();
            services.AddTransient<IAppFlow, AppFlow>();

            // Pages and their view models
            services.AddTransient<StartupPage>();
            services.AddTransient<StartupViewModel>();
            services.AddTransient<LoginPage>();
            services.AddTransient<LoginViewModel>();
            services.AddTransient<RegisterPage>();
            services.AddTransient<RegisterViewModel>();
            services.AddTransient<AccountStatusPage>();
            services.AddTransient<AccountStatusViewModel>();
            services.AddTransient<ShopHomePage>();
            services.AddTransient<ShopHomeViewModel>();
            services.AddTransient<CartPage>();
            services.AddTransient<CartViewModel>();
            services.AddTransient<ProfilePage>();
            services.AddTransient<ProfileViewModel>();
            services.AddTransient<IShoppingGate, ShoppingGate>();
            services.AddTransient<ICartService, CartService>();
            services.AddTransient<ProductListPage>();
            services.AddTransient<ProductListViewModel>();

            // Account
            services.AddTransient<IAccountRole, AccountRole>();
            services.AddTransient<IOrderService, OrderService>();
            services.AddTransient<IInboxService, InboxService>();
            services.AddTransient<OrderDetailsPage>();
            services.AddTransient<OrderDetailsViewModel>();
            services.AddTransient<ProductDetailsPage>();
            services.AddTransient<ProductDetailsViewModel>();
            services.AddTransient<OrdersPage>();
            services.AddTransient<OrdersViewModel>();
            services.AddTransient<IServiceBookingService, ServiceBookingService>();
            services.AddTransient<ServiceBookingsPage>();
            services.AddTransient<ServiceBookingsViewModel>();
            services.AddTransient<BookServicePage>();
            services.AddTransient<BookServiceViewModel>();
            services.AddTransient<NotificationsPage>();
            services.AddTransient<NotificationsViewModel>();
            services.AddTransient<CheckoutPage>();
            services.AddTransient<CheckoutViewModel>();
            services.AddTransient<IAccountService, AccountService>();

            // Products and categories
            services.AddTransient<ICatalogService, CatalogService>();

            // API
            services.AddSingleton(new ApiConfiguration());
#if ANDROID
            services.AddSingleton<IAuthService, FirebaseAuthService>();
            services.AddSingleton<IPushNotificationService, PushNotificationService>();
            services.AddSingleton<IAccessTokenProvider, FirebaseAccessTokenProvider>();
#else
            // Firebase is not set up on other platforms yet
            services.AddSingleton<IAuthService, UnsupportedAuthService>();
            services.AddSingleton<IPushNotificationService, UnsupportedPushNotificationService>();
            services.AddSingleton<IAccessTokenProvider, AnonymousAccessTokenProvider>();
#endif
            services.AddTransient<AuthorizationHandler>();
            services.AddHttpClient<IApiClient, ApiClient>((sp, client) =>
                {
                    var config = sp.GetRequiredService<ApiConfiguration>();
                    client.BaseAddress = config.BaseUrl;
                    client.Timeout = config.Timeout;
                })
                .AddHttpMessageHandler<AuthorizationHandler>();
        }
    }
}
