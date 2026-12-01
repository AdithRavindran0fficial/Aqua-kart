using Aqua_Kart.Models;
using Aqua_Kart.Services.Api;

namespace Aqua_Kart.Services.Catalog;

public sealed class CatalogService : ICatalogService
{
    private readonly IApiClient _api;

    public CatalogService(IApiClient api) => _api = api;

    public async Task<List<Category>> GetCategoriesAsync()
        => await _api.GetAsync<List<Category>>("api/mobile/categories") ?? [];

    public async Task<List<Product>> GetProductsAsync()
        => await _api.GetAsync<List<Product>>("api/mobile/products") ?? [];
}
