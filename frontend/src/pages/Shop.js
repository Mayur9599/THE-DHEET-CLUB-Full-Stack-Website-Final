import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { ChevronDown, X, Heart, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';
import { ShopSEO } from '../components/SEO';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLLECTIONS = {
  'all': {
    title: 'All T-Shirts',
    description: 'Explore the complete collection'
  },
  'oversized': {
    title: 'Oversized T-Shirts',
    description: 'Oversized / relaxed fits. Streetwear silhouettes'
  },
  'regular': {
    title: 'Regular Fit T-Shirts',
    description: 'Standard everyday fit. Clean and minimal designs'
  },
  'typography': {
    title: 'Typography T-Shirts',
    description: 'Word-based designs. Minimal or bold typography'
  }
};

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useCart();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [wishlistLoading, setWishlistLoading] = useState({});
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
    setLoading(true);
    try {
      const response = await axios.get(`${API}/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...products];

    if (currentCollection === 'oversized') {
      filtered = filtered.filter(p => p.fit_type === 'Oversized');
    } else if (currentCollection === 'regular') {
      filtered = filtered.filter(p => p.fit_type === 'Regular Fit');
    } else if (currentCollection === 'typography') {
      filtered = filtered.filter(p => p.type === 'typography' || p.type === 'word');
    }

    if (filters.fitType) {
      filtered = filtered.filter(p => p.fit_type === filters.fitType);
    }
    if (filters.size) {
      filtered = filtered.filter(p => p.sizes && p.sizes.includes(filters.size) && p.stock && p.stock[filters.size] > 0);
    }
    if (filters.minPrice) {
      filtered = filtered.filter(p => p.price >= parseInt(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter(p => p.price <= parseInt(filters.maxPrice));
    }
    if (filters.inStock) {
      filtered = filtered.filter(p => p.stock && Object.values(p.stock).some(stock => stock > 0));
    }

    setFilteredProducts(filtered);
  };

  const clearFilters = () => {
    setFilters({ fitType: '', size: '', minPrice: '', maxPrice: '', inStock: false });
  };

  const handleWishlistToggle = async (e, productId) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.error('Please login to add to wishlist');
      return;
    }

    setWishlistLoading(prev => ({ ...prev, [productId]: true }));

    try {
      if (isInWishlist(productId)) {
        const success = await removeFromWishlist(productId);
        if (success) toast.success('Removed from wishlist');
      } else {
        const success = await addToWishlist(productId);
        if (success) toast.success('Added to wishlist');
      }
    } finally {
      setWishlistLoading(prev => ({ ...prev, [productId]: false }));
    }
  };

  return (
    <>
      <ShopSEO category={currentCollection !== 'all' ? collectionData.title : null} />
      <div className="min-h-screen bg-bone-white pt-24 sm:pt-28 md:pt-32 px-4 md:px-8 pb-16 sm:pb-20 md:pb-24" data-testid="shop-page">
        <div className="max-w-[1600px] mx-auto">
          {/* Collection Header */}
          <div className="mb-8 sm:mb-12 md:mb-16">
            <h1 className="font-syne font-bold text-3xl sm:text-4xl md:text-5xl lg:text-7xl uppercase tracking-tight mb-2 sm:mb-4 text-dheet-black" data-testid="collection-title">
              {collectionData.title}
            </h1>
            <p className="text-ash-grey text-sm sm:text-base md:text-lg mb-4 sm:mb-6">{collectionData.description}</p>
            <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">{filteredProducts.length} Products</p>
          </div>

          {/* Collection Navigation - Horizontal Scroll on Mobile */}
          <div className="mb-8 sm:mb-12 pb-6 sm:pb-8 border-b border-ash-grey/20 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide">
              {Object.keys(COLLECTIONS).map((key) => (
                <Link
                  key={key}
                  to={`/shop?collection=${key}`}
                  className={`whitespace-nowrap text-xs sm:text-sm uppercase tracking-widest transition-colors px-3 py-2 sm:px-0 sm:py-0 rounded sm:rounded-none ${
                    currentCollection === key
                    ? 'text-dheet-black font-bold bg-sand-beige/30 sm:bg-transparent'
                    : 'text-ash-grey hover:text-dheet-black'
                }`}
                data-testid={`collection-${key}`}
              >
                {COLLECTIONS[key].title}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-12">
          {/* Mobile Filter Button */}
          <button
            onClick={() => setFiltersOpen(true)}
            className="lg:hidden flex items-center justify-center gap-2 w-full py-3 border border-ash-grey/30 text-sm uppercase tracking-widest text-dheet-black mb-4"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          {/* Filters Sidebar - Mobile Overlay */}
          <div className={`
            fixed inset-0 z-50 lg:relative lg:inset-auto
            ${filtersOpen ? 'block' : 'hidden lg:block'}
          `}>
            {/* Mobile Backdrop */}
            <div 
              className="absolute inset-0 bg-dheet-black/50 lg:hidden"
              onClick={() => setFiltersOpen(false)}
            />
            
            {/* Filter Panel */}
            <div className="absolute right-0 top-0 h-full w-80 bg-bone-white p-6 lg:relative lg:w-64 lg:p-0 lg:h-auto overflow-y-auto">
              <div className="sticky top-0 lg:top-32">
                <div className="flex items-center justify-between mb-6 lg:mb-8">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-dheet-black">Filters</h3>
                  <button onClick={() => setFiltersOpen(false)} className="lg:hidden text-dheet-black">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-6 lg:space-y-8">
                  {/* Fit Type */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-3 sm:mb-4 text-ash-grey">Fit Type</h4>
                    <div className="space-y-2 sm:space-y-3">
                      {['', 'Oversized', 'Regular Fit'].map((fit) => (
                        <label key={fit} className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="radio"
                            name="fitType"
                            value={fit}
                            checked={filters.fitType === fit}
                            onChange={(e) => setFilters({ ...filters, fitType: e.target.value })}
                            className="w-4 h-4 accent-dheet-black"
                          />
                          <span className="text-sm text-dheet-black group-hover:text-ash-grey transition-colors">
                            {fit || 'All Fits'}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Size */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-3 sm:mb-4 text-ash-grey">Size</h4>
                    <div className="flex flex-wrap gap-2">
                      {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                        <button
                          key={size}
                          onClick={() => setFilters({ ...filters, size: filters.size === size ? '' : size })}
                          className={`w-10 h-10 sm:w-12 sm:h-12 border text-xs sm:text-sm font-bold transition-all ${
                            filters.size === size
                              ? 'bg-dheet-black text-bone-white border-dheet-black'
                              : 'border-ash-grey/30 text-dheet-black hover:border-dheet-black'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Price Range */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-3 sm:mb-4 text-ash-grey">Price Range</h4>
                    <div className="space-y-3">
                      <input
                        type="number"
                        placeholder="Min Price"
                        value={filters.minPrice}
                        onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                        className="w-full bg-transparent border-b border-ash-grey/30 px-0 py-2 text-sm text-dheet-black focus:border-dheet-black focus:outline-none placeholder:text-ash-grey"
                      />
                      <input
                        type="number"
                        placeholder="Max Price"
                        value={filters.maxPrice}
                        onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                        className="w-full bg-transparent border-b border-ash-grey/30 px-0 py-2 text-sm text-dheet-black focus:border-dheet-black focus:outline-none placeholder:text-ash-grey"
                      />
                    </div>
                  </div>

                  {/* Availability */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-3 sm:mb-4 text-ash-grey">Availability</h4>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={filters.inStock}
                        onChange={(e) => setFilters({ ...filters, inStock: e.target.checked })}
                        className="w-4 h-4 accent-dheet-black"
                      />
                      <span className="text-sm text-dheet-black group-hover:text-ash-grey transition-colors">In Stock Only</span>
                    </label>
                  </div>

                  <div className="flex flex-col gap-3 pt-4 border-t border-ash-grey/20 lg:border-0 lg:pt-0">
                    <button
                      onClick={clearFilters}
                      className="text-sm uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors"
                    >
                      Clear All Filters
                    </button>
                    <button
                      onClick={() => setFiltersOpen(false)}
                      className="lg:hidden w-full py-3 bg-dheet-black text-bone-white text-sm uppercase tracking-widest font-bold"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="text-center py-16 sm:py-24">
                <p className="text-lg sm:text-xl text-ash-grey">Loading products...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-16 sm:py-24">
                <p className="text-lg sm:text-xl text-ash-grey">No products found</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-6 gap-y-8 sm:gap-y-12 md:gap-y-16" data-testid="products-grid">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="group relative" data-testid={`product-card-${product.id}`}>
                    {/* Wishlist Heart Button */}
                    <button
                      onClick={(e) => handleWishlistToggle(e, product.id)}
                      disabled={wishlistLoading[product.id]}
                      className={`absolute top-2 sm:top-4 right-2 sm:right-4 z-10 w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-bone-white/90 backdrop-blur-sm border transition-all duration-300 ${
                        isInWishlist(product.id)
                          ? 'border-dheet-black text-dheet-black'
                          : 'border-ash-grey/30 text-ash-grey hover:border-dheet-black hover:text-dheet-black'
                      }`}
                      data-testid={`wishlist-btn-${product.id}`}
                    >
                      <Heart className={`w-4 h-4 sm:w-5 sm:h-5 transition-all ${isInWishlist(product.id) ? 'fill-current' : ''}`} />
                    </button>

                    <Link to={`/product/${product.id}`}>
                      <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-3 sm:mb-4 md:mb-6">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:opacity-0 transition-opacity duration-500"
                        />
                        {product.images[1] && (
                          <img
                            src={product.images[1]}
                            alt={product.name}
                            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                          />
                        )}
                        {product.limited && (
                          <span className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-dheet-black text-bone-white px-2 sm:px-4 py-1 sm:py-2 text-[10px] sm:text-xs uppercase tracking-widest font-bold">
                            Limited
                          </span>
                        )}
                      </div>
                      <div className="space-y-1 sm:space-y-2">
                        <h3 className="font-syne font-bold text-sm sm:text-base md:text-xl uppercase tracking-tight text-dheet-black line-clamp-2">{product.name}</h3>
                        <p className="text-[10px] sm:text-xs text-ash-grey uppercase tracking-widest">{product.fit_type}</p>
                        <p className="text-sm sm:text-base md:text-lg font-medium text-dheet-black">₹{product.price}</p>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </>
  );
};

export default Shop;
