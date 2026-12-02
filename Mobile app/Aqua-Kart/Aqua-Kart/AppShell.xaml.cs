using Aqua_Kart.Navigation;
using Aqua_Kart.Views.Auth;

namespace Aqua_Kart
{
    public partial class AppShell : Shell
    {
        public AppShell()
        {
            InitializeComponent();

            // Opened on top of the login page
            Routing.RegisterRoute(Routes.Register, typeof(RegisterPage));

            // The sign-in page opened over the shopping screens, with a Back button
            Routing.RegisterRoute(Routes.SignIn, typeof(LoginPage));
        }
    }
}
