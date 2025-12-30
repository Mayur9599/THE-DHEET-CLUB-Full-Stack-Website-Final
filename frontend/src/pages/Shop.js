import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Filter } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    collection: searchParams.get('collection') || '',
    limited: searchParams.get('limited') === 'true',
    newDrop: searchParams.get('newDrop') === 'true',
    bestseller: searchParams.get('bestseller') === 'true'
  });

  useEffect(() => {
    fetchCollections();
    fetchProducts();
  }, [filters]);

  const fetchCollections = async () => {
    try {
      const response = await axios.get(`${API}/collections`);
      setCollections(response.data);
    } catch (error) {
      console.error('Failed to fetch collections:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const params = {};
      if (filters.collection) params.collection = filters.collection;
      if (filters.limited) params.limited = true;
      if (filters.newDrop) params.new_drop = true;
      if (filters.bestseller) params.bestseller = true;

      const response = await axios.get(`${API}/products`, { params });
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    // Update URL
    const newParams = {};
    if (newFilters.collection) newParams.collection = newFilters.collection;
    if (newFilters.limited) newParams.limited = 'true';
    if (newFilters.newDrop) newParams.newDrop = 'true';
    if (newFilters.bestseller) newParams.bestseller = 'true';
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setFilters({ collection: '', limited: false, newDrop: false, bestseller: false });
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-dheet-black pt-32 px-4 md:px-8 pb-24" data-testid="shop-page">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="mb-16">
          <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-6" data-testid="shop-title">Shop</h1>
          <div className="flex items-center justify-between">
            <p className="text-ash-grey text-sm uppercase tracking-widest">{products.length} Products</p>
            <button 
              onClick={() => setFilterOpen(!filterOpen)} 
              className="flex items-center gap-2 text-sm uppercase tracking-widest hover:text-sand-beige transition-colors"
              data-testid="filter-toggle"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>

        {/* Filters */}
        {filterOpen && (
          <div className="mb-12 p-8 border border-ash-grey/20 space-y-6" data-testid="filter-panel">
            {/* Collections */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Collection</h3>
              <div className="space-y-2">
                {collections.map((collection) => (
                  <label key={collection} className="flex items-center gap-3 cursor-pointer">
                    <input 
                      type="radio" 
                      name="collection" 
                      checked={filters.collection === collection}
                      onChange={() => handleFilterChange('collection', collection)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">{collection}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Quick Filters */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Quick Filters</h3>
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={filters.limited}
                    onChange={(e) => handleFilterChange('limited', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Limited Pieces</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={filters.newDrop}
                    onChange={(e) => handleFilterChange('newDrop', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">New Drop</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={filters.bestseller}
                    onChange={(e) => handleFilterChange('bestseller', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Bestsellers</span>
                </label>
              </div>
            </div>

            <button 
              onClick={clearFilters} 
              className="text-sm uppercase tracking-widest text-ash-grey hover:text-bone-white transition-colors"
              data-testid="clear-filters-button"
            >
              Clear All Filters
            </button>
          </div>
        )}

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-16" data-testid="products-grid">
          {products.map((product) => (
            <Link 
              to={`/product/${product.id}`} 
              key={product.id} 
              className="group"
              data-testid={`product-card-${product.id}`}
            >
              <div className="relative overflow-hidden aspect-[3/4] bg-[#1a1a1a] mb-6">
                <img 
                  src={product.images[0]} 
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:opacity-90 transition-opacity duration-500"
                />
                {product.limited && (
                  <span className="absolute top-4 left-4 bg-bone-white text-dheet-black px-4 py-2 text-xs uppercase tracking-widest font-bold">
                    Limited
                  </span>
                )}
                {product.newDrop && (
                  <span className="absolute top-4 right-4 bg-bone-white text-dheet-black px-4 py-2 text-xs uppercase tracking-widest font-bold">
                    New
                  </span>
                )}
              </div>
              <div className="space-y-2">
                <h3 className="font-syne font-bold text-xl uppercase tracking-tight">{product.name}</h3>
                <p className="text-sm text-ash-grey uppercase tracking-widest">{product.collection}</p>
                <p className="text-lg font-medium">₹{product.price}</p>
              </div>
            </Link>
          ))}
        </div>

        {products.length === 0 && (
          <div className="text-center py-24">
            <p className="text-xl text-ash-grey">No products found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Shop;