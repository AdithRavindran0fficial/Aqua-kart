using Aqua_Kart.Models;

namespace Aqua_Kart.Services.Catalog;

public interface ICatalogService
{
    Task<List<Category>> GetCategoriesAsync();

    Task<List<Product>> GetProductsAsync();
}
