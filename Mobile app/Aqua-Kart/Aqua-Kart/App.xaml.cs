using Microsoft.Extensions.DependencyInjection;

namespace Aqua_Kart
{
    public partial class App : Application
    {
        private readonly AppShell _startupShell;

        public App(AppShell startupShell)
        {
            InitializeComponent();
            _startupShell = startupShell;
        }

        protected override Window CreateWindow(IActivationState? activationState)
        {
            return new Window(_startupShell);
        }
    }
}