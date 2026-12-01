namespace Aqua_Kart.Navigation;

/// <summary>Decides which screens the user sees.</summary>
public interface IAppFlow
{
    /// <summary>Loads the signed-in user's profile and opens the matching screen.</summary>
    Task OpenSignedInAsync();

    Task SignOutAsync();
}
