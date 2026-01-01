import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { ChevronDown, X } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLLECTIONS = {
  'all': {
    title: 'All T-Shirts',
    description: 'Explore the complete collection'
  },
  'oversized': {
    title: 'Oversized T-Shirts',
    description: 'Boxy fits. Streetwear silhouettes. Premium heavy GSM'
  },
  'regular': {
    title: 'Regular Fit T-Shirts',
    description: 'Clean everyday fits. Minimal branding'
  },
  'graphic': {
    title: 'Graphic T-Shirts',
    description: 'Statement visuals. Typography and coded designs'
  },
  'minimal': {
    title: 'Minimal T-Shirts',
    description: 'Logo-less designs. Silent Power aesthetic'
  },
  'drop': {
    title: 'Drop Collection',
    description: 'Limited First Strike pieces. No restock'
  },
  'bestsellers': {
    title: 'Best Sellers',
    description: 'Most wanted pieces. Proven favourites'
  }
};

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({
    fitType: '',
    size: '',
    minPrice: '',
    maxPrice: '',
    inStock: false
  });

  const currentCollection = searchParams.get('collection') || 'all';
  const collectionData = COLLECTIONS[currentCollection] || COLLECTIONS.all;

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [products, currentCollection, filters]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...products];

    // Collection filter
    if (currentCollection === 'oversized') {
      filtered = filtered.filter(p => p.fit_type === 'Oversized');
    } else if (currentCollection === 'regular') {
      filtered = filtered.filter(p => p.fit_type === 'Regular Fit');
    } else if (currentCollection === 'graphic') {
      filtered = filtered.filter(p => p.type === 'graphic');
    } else if (currentCollection === 'minimal') {
      filtered = filtered.filter(p => p.type === 'minimal');
    } else if (currentCollection === 'drop') {
      filtered = filtered.filter(p => p.limited === true);
    } else if (currentCollection === 'bestsellers') {
      filtered = filtered.filter(p => p.bestseller === true);
    }

    // Fit type filter
    if (filters.fitType) {
      filtered = filtered.filter(p => p.fit_type === filters.fitType);
    }

    // Size filter
    if (filters.size) {
      filtered = filtered.filter(p => p.sizes.includes(filters.size) && p.stock[filters.size] > 0);
    }

    // Price filter
    if (filters.minPrice) {
      filtered = filtered.filter(p => p.price >= parseInt(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter(p => p.price <= parseInt(filters.maxPrice));
    }

    // Stock filter
    if (filters.inStock) {
      filtered = filtered.filter(p => {
        return Object.values(p.stock).some(stock => stock > 0);
      });
    }

    setFilteredProducts(filtered);
  };

  const clearFilters = () => {
    setFilters({
      fitType: '',
      size: '',
      minPrice: '',
      maxPrice: '',
      inStock: false
    });
  };

  return (
    <div className="min-h-screen bg-dheet-black pt-32 px-4 md:px-8 pb-24" data-testid="shop-page">
      <div className="max-w-[1600px] mx-auto">
        {/* Collection Header */}
        <div className="mb-16">
          <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-4" data-testid="collection-title">
            {collectionData.title}
          </h1>
          <p className="text-ash-grey text-base md:text-lg mb-6">{collectionData.description}</p>
          <p className="text-sm text-ash-grey uppercase tracking-widest">{filteredProducts.length} Products</p>
        </div>

        {/* Collection Navigation */}
        <div className="mb-12 pb-8 border-b border-ash-grey/20">
          <div className="flex flex-wrap gap-4">
            {Object.keys(COLLECTIONS).map((key) => (
              <Link
                key={key}
                to={`/shop?collection=${key}`}
                className={`text-sm uppercase tracking-widest transition-colors ${
                  currentCollection === key
                    ? 'text-bone-white font-bold'
                    : 'text-ash-grey hover:text-bone-white'
                }`}
                data-testid={`collection-${key}`}
              >
                {COLLECTIONS[key].title}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex gap-12">
          {/* Filters Sidebar */}
          <div className={`${filtersOpen ? 'block' : 'hidden'} lg:block w-full lg:w-64 flex-shrink-0`}>
            <div className="sticky top-32">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-sm font-bold uppercase tracking-widest">Filters</h3>
                <button
                  onClick={() => setFiltersOpen(false)}
                  className="lg:hidden"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-8">
                {/* Fit Type */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Fit Type</h4>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name="fitType"
                        value=""
                        checked={filters.fitType === ''}
                        onChange={(e) => setFilters({ ...filters, fitType: '' })}
                        className="w-4 h-4"
                      />
                      <span className="text-sm group-hover:text-bone-white transition-colors">All Fits</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name="fitType"
                        value="Oversized"
                        checked={filters.fitType === 'Oversized'}
                        onChange={(e) => setFilters({ ...filters, fitType: e.target.value })}
                        className="w-4 h-4"
                      />
                      <span className="text-sm group-hover:text-bone-white transition-colors">Oversized</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name="fitType"
                        value="Regular Fit"
                        checked={filters.fitType === 'Regular Fit'}
                        onChange={(e) => setFilters({ ...filters, fitType: e.target.value })}
                        className="w-4 h-4"
                      />
                      <span className="text-sm group-hover:text-bone-white transition-colors">Regular Fit</span>
                    </label>
                  </div>
                </div>

                {/* Size */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Size</h4>
                  <div className="flex flex-wrap gap-2">
                    {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                      <button
                        key={size}
                        onClick={() => setFilters({ ...filters, size: filters.size === size ? '' : size })}
                        className={`w-12 h-12 border text-sm font-bold transition-all ${
                          filters.size === size
                            ? 'bg-bone-white text-dheet-black border-bone-white'
                            : 'border-ash-grey/30 hover:border-bone-white'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Price Range</h4>
                  <div className="space-y-3">
                    <input
                      type="number"
                      placeholder="Min Price"
                      value={filters.minPrice}
                      onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                      className="w-full bg-transparent border-b border-ash-grey/30 px-0 py-2 text-sm focus:border-bone-white focus:outline-none transition-colors"
                    />
                    <input
                      type="number"
                      placeholder="Max Price"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                      className="w-full bg-transparent border-b border-ash-grey/30 px-0 py-2 text-sm focus:border-bone-white focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Availability */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Availability</h4>
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={filters.inStock}
                      onChange={(e) => setFilters({ ...filters, inStock: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span className="text-sm group-hover:text-bone-white transition-colors">In Stock Only</span>
                  </label>
                </div>

                <button
                  onClick={clearFilters}
                  className="text-sm uppercase tracking-widest text-ash-grey hover:text-bone-white transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1">
            {/* Mobile Filter Toggle */}
            <button
              onClick={() => setFiltersOpen(true)}
              className="lg:hidden mb-8 flex items-center gap-2 text-sm uppercase tracking-widest"
            >
              Filters
              <ChevronDown className="w-4 h-4" />
            </button>

            {filteredProducts.length === 0 ? (
              <div className="text-center py-24">
                <p className="text-xl text-ash-grey">No products found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-16" data-testid="products-grid">
                {filteredProducts.map((product) => (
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
                        className="w-full h-full object-cover group-hover:opacity-0 transition-opacity duration-500"
                      />
                      <img
                        src={product.images[1]}
                        alt={product.name}
                        className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                      />
                      {product.limited && (
                        <span className="absolute top-4 left-4 bg-bone-white text-dheet-black px-4 py-2 text-xs uppercase tracking-widest font-bold">
                          Limited Drop
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-syne font-bold text-xl uppercase tracking-tight">{product.name}</h3>
                      <p className="text-xs text-ash-grey uppercase tracking-widest">{product.fit_type}</p>
                      <p className="text-lg font-medium">₹{product.price}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shop;
