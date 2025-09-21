import { useState, useEffect } from 'react';
import ProductCard from '../components/ProductCard';
import ecoProducts from '../data/ecoProducts';

const API_BASE = import.meta.env?.VITE_API_BASE || window.__API_BASE__ || 'http://127.0.0.1:5000';

const Products = ({ globalSearchTerm, setGlobalSearchTerm }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availableLocations, setAvailableLocations] = useState([]);
  const [sortOption, setSortOption] = useState('-created_at'); // default newest first

  // Fetch products from API
  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchLocations();
  }, []);

  // Refetch products when sort changes
  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortOption]);

  // Use global search term when coming from navbar
  useEffect(() => {
    if (globalSearchTerm) {
      setSearchTerm(globalSearchTerm);
      // Clear other filters when using global search
      setSelectedCategory('');
      setSelectedLocation('');
      // Clear global search term so it doesn't interfere with local search
      setGlobalSearchTerm('');
    }
  }, [globalSearchTerm, setGlobalSearchTerm]);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Fetch all pages if the API is paginated
      const all = [];
      let url = `${API_BASE}/api/products/products/?ordering=${encodeURIComponent(sortOption)}`;
      let safetyCounter = 0;
      while (url && safetyCounter < 50) {
        // prevent infinite loops
        safetyCounter += 1;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('Failed to fetch from API');
        const data = await resp.json();
        if (Array.isArray(data)) {
          all.push(...data);
          // non-paginated
          url = null;
        } else {
          if (Array.isArray(data.results)) all.push(...data.results);
          url = data.next;
        }
      }
      setProducts(all);
    } catch (error) {
      console.error('Error fetching products from API:', error);
      // Fallback to mock data
      setProducts(ecoProducts);
      setError('Using offline data. Some features may be limited.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/merchants/public/stores/`);
      if (response.ok) {
        const data = await response.json();
        const stores = Array.isArray(data) ? data : (data.results || []);
        const cities = [...new Set(stores.map(s => (s.city || '').trim()).filter(Boolean))].sort();
        setAvailableLocations(cities);
      } else {
        // Fallback to common Indian cities if API fails
        setAvailableLocations(['Bengaluru', 'Mumbai', 'Delhi', 'Chennai', 'Hyderabad', 'Pune']);
      }
    } catch (e) {
      console.error('Error fetching locations from stores:', e);
      setAvailableLocations(['Bengaluru', 'Mumbai', 'Delhi', 'Chennai', 'Hyderabad', 'Pune']);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/products/categories/`);
      if (response.ok) {
        const data = await response.json();
        const categoryList = data.results || data;
        setCategories(categoryList.map(cat => cat.name));
      } else {
        throw new Error('Failed to fetch categories');
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      // Fallback to mock categories
      setCategories(['Personal Care', 'Cleaning', 'Bags & Accessories', 'Kitchen & Dining', 'Home & Decor', 'Clothing', 'Accessories', 'Stationery']);
    }
  };

  // Filter products based on search criteria
  const filteredProducts = products.filter(product => {
    const productName = product.name || '';
    const productBrand = product.brand_name || product.brand || '';
    const productDescription = product.description || product.short_description || '';
    const productTags = product.tags || [];
    const productCategory = product.category_name || product.category || '';
    
    const matchesSearch = productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         productBrand.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         productDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         productTags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (product.alternatives && product.alternatives.some(alt => alt.toLowerCase().includes(searchTerm.toLowerCase())));

    const matchesCategory = !selectedCategory || productCategory === selectedCategory;
    const matchesLocation = !selectedLocation || (product.location && product.location === selectedLocation);

    return matchesSearch && matchesCategory && matchesLocation;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-green-100 to-blue-50 w-full">
      <div className="w-full py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-green-800 mb-4">
            🛍️ Eco-Friendly Products
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Discover sustainable alternatives to everyday products from trusted brands across India
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-6 mx-4">
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Search and Filters */}
        <div className="bg-gradient-to-r from-green-100 to-blue-100 rounded-xl shadow-sm border border-green-200 p-6 mb-8 mx-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🔍 Search Products
              </label>
              <input
                type="text"
                placeholder="Search by name, brand, or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              />
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📂 Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* Location Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📍 Location
              </label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              >
                <option value="">All Locations</option>
                {availableLocations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Filters */}
          {(selectedCategory || selectedLocation || searchTerm) && (
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="text-sm text-gray-600">Active filters:</span>
              {searchTerm && (
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                  Search: "{searchTerm}"
                  <button onClick={() => setSearchTerm('')} className="text-green-600 hover:text-green-800">×</button>
                </span>
              )}
              {selectedCategory && (
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                  {selectedCategory}
                  <button onClick={() => setSelectedCategory('')} className="text-blue-600 hover:text-blue-800">×</button>
                </span>
              )}
              {selectedLocation && (
                <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                  {selectedLocation}
                  <button onClick={() => setSelectedLocation('')} className="text-purple-600 hover:text-purple-800">×</button>
                </span>
              )}
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('');
                  setSelectedLocation('');
                }}
                className="text-gray-500 hover:text-gray-700 text-sm underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Results Count */}
        <div className="mb-6">
          {isLoading ? (
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-48"></div>
            </div>
          ) : (
            <p className="text-gray-600">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          )}
        </div>

        {/* Product Grid */}
        {isLoading ? (
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white/80 backdrop-blur-sm shadow-lg rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] w-full bg-gray-200"></div>
                <div className="p-5">
                  <div className="h-6 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded mb-3"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product, index) => (
              <ProductCard key={product.id || index} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-medium text-gray-700 mb-2">No products found</h3>
            <p className="text-gray-500">Try adjusting your search criteria or clearing the filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Products;
