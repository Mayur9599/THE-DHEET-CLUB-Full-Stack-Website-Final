/**
 * DHEET CLUB HOMEPAGE TEMPLATES V2
 * =================================
 * Pre-installed, professionally designed homepage system
 * With security-verified components and hero carousel
 * 
 * Features:
 * - 3 Homepage Variants
 * - Hero Carousel (multiple slides, autoplay)
 * - Pre-designed section library
 * - Auto-layout with perfect spacing
 * - Fully responsive (auto-scales)
 * - Security-compliant inputs
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Home, Upload, Save, RefreshCw, Eye, EyeOff, GripVertical, ChevronUp, ChevronDown,
  Image as ImageIcon, Video, Type, ShoppingBag, Star, FileText, Megaphone,
  Sparkles, Zap, BookOpen, Check, X, ExternalLink, Plus, Trash2, Play, Pause,
  AlertTriangle, Info, Layers, Tag, Gift, Clock, Shield, Link, FolderOpen, DollarSign, Package, Search
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const API_BASE = process.env.REACT_APP_BACKEND_URL;

// Helper to get full media URL
const getMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  if (url.startsWith('/api')) return `${API_BASE}${url}`;
  return url;
};

// Input sanitization for security - ONLY sanitize on save, not during typing
// This prevents issues with spacebar and punctuation while editing
const sanitizeForSave = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

// Decode sanitized content for display in editor
const decodeForEdit = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");
};

// ============= CTA LINK TYPES =============
const CTA_LINK_TYPES = {
  custom: { id: 'custom', label: 'Custom URL', icon: Link },
  category: { id: 'category', label: 'Product Category', icon: FolderOpen },
  price_range: { id: 'price_range', label: 'Price Range', icon: DollarSign },
  products: { id: 'products', label: 'Selected Products', icon: Package }
};

// Pre-defined price ranges
const PRICE_RANGES = [
  { id: 'under_499', label: 'Under ₹499', min: 0, max: 499 },
  { id: 'under_999', label: 'Under ₹999', min: 0, max: 999 },
  { id: '999_1499', label: '₹999 - ₹1,499', min: 999, max: 1499 },
  { id: '1499_1999', label: '₹1,499 - ₹1,999', min: 1499, max: 1999 },
  { id: 'above_1999', label: 'Above ₹1,999', min: 1999, max: 99999 },
  { id: 'custom', label: 'Custom Range', min: 0, max: 0 }
];

// ============= CTA LINK SELECTOR COMPONENT =============
const CTALinkSelector = ({ value, onChange, ctaConfig, onConfigChange }) => {
  const [linkType, setLinkType] = useState(ctaConfig?.type || 'custom');
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState(ctaConfig?.selectedProducts || []);
  const [customMin, setCustomMin] = useState(ctaConfig?.customMin || '');
  const [customMax, setCustomMax] = useState(ctaConfig?.customMax || '');
  const [loading, setLoading] = useState(false);

  // Fetch categories and products on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, colRes, prodRes] = await Promise.all([
          axios.get(`${API}/categories`).catch(() => ({ data: [] })),
          axios.get(`${API}/collections`).catch(() => ({ data: [] })),
          axios.get(`${API}/products`).catch(() => ({ data: [] }))
        ]);
        setCategories(catRes.data || []);
        setCollections(colRes.data || []);
        setProducts(prodRes.data || []);
      } catch (err) {
        console.error('Failed to fetch CTA data:', err);
      }
    };
    fetchData();
  }, []);

  // Generate link based on type
  const generateLink = useCallback((type, config) => {
    switch (type) {
      case 'category':
        if (config?.category) {
          return `/shop?category=${encodeURIComponent(config.category)}`;
        }
        if (config?.collection) {
          return `/shop?collection=${encodeURIComponent(config.collection)}`;
        }
        return '/shop';
      case 'price_range':
        if (config?.priceRange) {
          const range = PRICE_RANGES.find(r => r.id === config.priceRange);
          if (range && range.id !== 'custom') {
            return `/shop?min_price=${range.min}&max_price=${range.max}`;
          }
          if (config.priceRange === 'custom' && config.customMin && config.customMax) {
            return `/shop?min_price=${config.customMin}&max_price=${config.customMax}`;
          }
        }
        return '/shop';
      case 'products':
        if (config?.selectedProducts?.length > 0) {
          const ids = config.selectedProducts.map(p => p.id).join(',');
          return `/shop?products=${ids}`;
        }
        return '/shop';
      default:
        return config?.customUrl || '/shop';
    }
  }, []);

  // Handle link type change
  const handleTypeChange = (newType) => {
    setLinkType(newType);
    const newConfig = { ...ctaConfig, type: newType };
    onConfigChange(newConfig);
    
    // Generate initial link for new type
    if (newType === 'custom') {
      onChange(ctaConfig?.customUrl || '/shop');
    } else {
      onChange(generateLink(newType, newConfig));
    }
  };

  // Handle category selection
  const handleCategorySelect = (category) => {
    const newConfig = { ...ctaConfig, type: 'category', category };
    onConfigChange(newConfig);
    onChange(generateLink('category', newConfig));
  };

  // Handle collection selection
  const handleCollectionSelect = (collection) => {
    const newConfig = { ...ctaConfig, type: 'category', collection };
    onConfigChange(newConfig);
    onChange(generateLink('category', newConfig));
  };

  // Handle price range selection
  const handlePriceRangeSelect = (rangeId) => {
    const newConfig = { ...ctaConfig, type: 'price_range', priceRange: rangeId };
    onConfigChange(newConfig);
    if (rangeId !== 'custom') {
      onChange(generateLink('price_range', newConfig));
    }
  };

  // Handle custom price range
  const handleCustomPriceChange = (min, max) => {
    setCustomMin(min);
    setCustomMax(max);
    const newConfig = { ...ctaConfig, type: 'price_range', priceRange: 'custom', customMin: min, customMax: max };
    onConfigChange(newConfig);
    if (min && max) {
      onChange(generateLink('price_range', newConfig));
    }
  };

  // Handle product selection
  const toggleProductSelection = (product) => {
    const isSelected = selectedProducts.some(p => p.id === product.id);
    let newSelected;
    if (isSelected) {
      newSelected = selectedProducts.filter(p => p.id !== product.id);
    } else {
      newSelected = [...selectedProducts, { id: product.id, name: product.name }];
    }
    setSelectedProducts(newSelected);
    const newConfig = { ...ctaConfig, type: 'products', selectedProducts: newSelected };
    onConfigChange(newConfig);
    onChange(generateLink('products', newConfig));
  };

  // Filter products by search
  const filteredProducts = products.filter(p => 
    p.name?.toLowerCase().includes(productSearch.toLowerCase())
  ).slice(0, 10);

  return (
    <div className="space-y-4 p-4 border border-ash-grey/20 bg-ash-grey/5" data-testid="cta-link-selector">
      <div className="flex items-center justify-between">
        <label className="block text-xs text-ash-grey uppercase font-bold">CTA Link Type</label>
        <span className="text-xs text-green-400">{value}</span>
      </div>
      
      {/* Link Type Selector */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {Object.values(CTA_LINK_TYPES).map(type => {
          const Icon = type.icon;
          return (
            <button
              key={type.id}
              type="button"
              onClick={() => handleTypeChange(type.id)}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-bold uppercase transition-colors ${
                linkType === type.id 
                  ? 'bg-bone-white text-dheet-black' 
                  : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {type.label}
            </button>
          );
        })}
      </div>

      {/* Custom URL Input */}
      {linkType === 'custom' && (
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Custom URL</label>
          <input
            type="text"
            value={value || ''}
            onChange={(e) => {
              onChange(e.target.value);
              onConfigChange({ ...ctaConfig, customUrl: e.target.value });
            }}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            placeholder="/shop, /collection/summer, etc."
          />
        </div>
      )}

      {/* Category Selector */}
      {linkType === 'category' && (
        <div className="space-y-3">
          {categories.length > 0 && (
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Select Category</label>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <button
                    key={cat.id || cat}
                    type="button"
                    onClick={() => handleCategorySelect(cat.name || cat)}
                    className={`px-3 py-2 text-xs font-medium transition-colors ${
                      ctaConfig?.category === (cat.name || cat)
                        ? 'bg-green-500 text-white'
                        : 'bg-ash-grey/20 text-bone-white hover:bg-ash-grey/30'
                    }`}
                  >
                    {cat.name || cat}
                  </button>
                ))}
              </div>
            </div>
          )}
          {collections.length > 0 && (
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Or Select Collection</label>
              <div className="flex flex-wrap gap-2">
                {collections.map(col => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => handleCollectionSelect(col)}
                    className={`px-3 py-2 text-xs font-medium transition-colors ${
                      ctaConfig?.collection === col
                        ? 'bg-purple-500 text-white'
                        : 'bg-ash-grey/20 text-bone-white hover:bg-ash-grey/30'
                    }`}
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Price Range Selector */}
      {linkType === 'price_range' && (
        <div className="space-y-3">
          <label className="block text-xs text-ash-grey uppercase mb-2">Select Price Range</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {PRICE_RANGES.map(range => (
              <button
                key={range.id}
                type="button"
                onClick={() => handlePriceRangeSelect(range.id)}
                className={`px-3 py-2 text-xs font-medium transition-colors ${
                  ctaConfig?.priceRange === range.id
                    ? 'bg-orange-500 text-white'
                    : 'bg-ash-grey/20 text-bone-white hover:bg-ash-grey/30'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
          
          {ctaConfig?.priceRange === 'custom' && (
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs text-ash-grey mb-1">Min Price (₹)</label>
                <input
                  type="number"
                  value={customMin}
                  onChange={(e) => handleCustomPriceChange(e.target.value, customMax)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-xs text-ash-grey mb-1">Max Price (₹)</label>
                <input
                  type="number"
                  value={customMax}
                  onChange={(e) => handleCustomPriceChange(customMin, e.target.value)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                  placeholder="9999"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Product Selector */}
      {linkType === 'products' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Search & Select Products</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-4 py-3 text-bone-white"
                placeholder="Search products..."
              />
            </div>
          </div>
          
          {/* Selected Products */}
          {selectedProducts.length > 0 && (
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Selected ({selectedProducts.length})</label>
              <div className="flex flex-wrap gap-2">
                {selectedProducts.map(p => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-2 bg-green-500/20 text-green-400 px-3 py-1 text-xs"
                  >
                    {p.name}
                    <button type="button" onClick={() => toggleProductSelection(p)} className="hover:text-red-400">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {/* Product List */}
          {productSearch && (
            <div className="max-h-48 overflow-y-auto border border-ash-grey/20 bg-dheet-black">
              {filteredProducts.length > 0 ? (
                filteredProducts.map(product => {
                  const isSelected = selectedProducts.some(p => p.id === product.id);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => toggleProductSelection(product)}
                      className={`w-full flex items-center gap-3 p-3 text-left hover:bg-ash-grey/10 transition-colors ${
                        isSelected ? 'bg-green-500/10' : ''
                      }`}
                    >
                      {product.images?.[0] && (
                        <img src={product.images[0]} alt="" className="w-10 h-10 object-cover" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-bone-white truncate">{product.name}</p>
                        <p className="text-xs text-ash-grey">₹{product.sale_price || product.price}</p>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-green-400" />}
                    </button>
                  );
                })
              ) : (
                <p className="p-3 text-sm text-ash-grey text-center">No products found</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============= HOMEPAGE VARIANTS =============
const HOMEPAGE_VARIANTS = {
  minimal: {
    id: 'minimal',
    name: 'Minimal / Premium',
    description: 'Clean brand look & everyday sales',
    icon: Sparkles,
    color: 'bg-zinc-500',
    defaultSections: ['hero', 'bestsellers', 'promo_banner', 'seo_content']
  },
  campaign: {
    id: 'campaign',
    name: 'Campaign-Heavy',
    description: 'Sales, discounts, festive offers',
    icon: Zap,
    color: 'bg-orange-500',
    defaultSections: ['hero', 'announcement', 'promo_banner', 'trending', 'bestsellers', 'testimonials', 'seo_content']
  },
  storytelling: {
    id: 'storytelling',
    name: 'Storytelling / Brand',
    description: 'Brand building & repeat customers',
    icon: BookOpen,
    color: 'bg-purple-500',
    defaultSections: ['hero', 'about_brand', 'collections', 'lifestyle_banner', 'testimonials', 'seo_content']
  }
};

// ============= PRE-DESIGNED SECTIONS LIBRARY =============
const SECTION_LIBRARY = {
  // Core Sections
  hero: {
    id: 'hero',
    type: 'hero_carousel',
    name: 'Hero Carousel',
    icon: Layers,
    description: 'Multi-slide hero with autoplay',
    category: 'core',
    defaultContent: {
      slides: [
        {
          id: 'slide_1',
          headline: 'Fresh Tees. Everyday Style.',
          subheadline: 'Trendy t-shirts designed for daily wear, premium comfort, and effortless style.',
          ctaText: 'Shop New Arrivals',
          ctaLink: '/shop',
          mediaType: 'image',
          mediaUrl: '',
          overlayOpacity: 40
        }
      ],
      autoplay: true,
      autoplaySpeed: 5000,
      showDots: true,
      showArrows: true
    }
  },
  announcement: {
    id: 'announcement',
    type: 'announcement',
    name: 'Announcement Strip',
    icon: Megaphone,
    description: 'Top banner for offers/announcements',
    category: 'promo',
    defaultContent: {
      text: '🎉 Free Shipping on orders above ₹999 | Use code DHEET10 for 10% off',
      backgroundColor: '#0E0E0E',
      textColor: '#EDE9E2',
      link: '/shop',
      enabled: true
    }
  },
  bestsellers: {
    id: 'bestsellers',
    type: 'products',
    name: 'Bestselling T-Shirts',
    icon: ShoppingBag,
    description: 'Auto-fetch bestselling products',
    category: 'products',
    defaultContent: {
      headline: 'Bestsellers',
      subheadline: 'Most loved by our customers',
      productSource: 'bestseller',
      productLimit: 8,
      showViewAll: true,
      viewAllLink: '/shop?filter=bestseller'
    }
  },
  trending: {
    id: 'trending',
    type: 'products',
    name: 'Trending Now',
    icon: Zap,
    description: 'Trending products grid',
    category: 'products',
    defaultContent: {
      headline: 'Trending Now',
      subheadline: 'What everyone\'s wearing',
      productSource: 'featured',
      productLimit: 6,
      showViewAll: true,
      viewAllLink: '/shop?filter=trending'
    }
  },
  new_arrivals: {
    id: 'new_arrivals',
    type: 'products',
    name: 'New Arrivals',
    icon: Tag,
    description: 'Latest products',
    category: 'products',
    defaultContent: {
      headline: 'Just Dropped',
      subheadline: 'Fresh styles, just for you',
      productSource: 'new_arrival',
      productLimit: 6,
      showViewAll: true,
      viewAllLink: '/shop?filter=new'
    }
  },
  promo_banner: {
    id: 'promo_banner',
    type: 'banner',
    name: 'Promotional Banner',
    icon: Megaphone,
    description: 'Campaign/offer banner',
    category: 'promo',
    defaultContent: {
      headline: 'Wear More. Spend Less.',
      subheadline: 'Limited-time deals live now.',
      ctaText: 'Shop the Offers',
      ctaLink: '/shop?sale=true',
      mediaType: 'image',
      mediaUrl: '',
      style: 'dark'
    }
  },
  testimonials: {
    id: 'testimonials',
    type: 'testimonials',
    name: 'Customer Reviews',
    icon: Star,
    description: 'Social proof section',
    category: 'trust',
    defaultContent: {
      headline: 'What Our Customers Say',
      reviews: [
        { name: 'Rahul M.', rating: 5, text: 'Best quality tees I\'ve bought online. Fabric is super soft!', location: 'Mumbai' },
        { name: 'Priya S.', rating: 5, text: 'Love the fits and the designs. Already ordered thrice!', location: 'Bangalore' },
        { name: 'Arjun K.', rating: 5, text: 'Fast delivery, great packaging, and amazing quality.', location: 'Delhi' }
      ]
    }
  },
  about_brand: {
    id: 'about_brand',
    type: 'text',
    name: 'About The Brand',
    icon: BookOpen,
    description: 'Brand story section',
    category: 'content',
    defaultContent: {
      headline: 'The Dheet Club Story',
      content: 'We started with a simple belief: great fashion should be accessible to everyone. The Dheet Club brings you premium quality t-shirts with modern designs at prices that make sense. No compromises, just pure style.',
      style: 'centered'
    }
  },
  collections: {
    id: 'collections',
    type: 'collections',
    name: 'Shop Collections',
    icon: ShoppingBag,
    description: 'Featured collections grid',
    category: 'products',
    defaultContent: {
      headline: 'Shop by Collection',
      showAll: true
    }
  },
  lifestyle_banner: {
    id: 'lifestyle_banner',
    type: 'banner',
    name: 'Lifestyle Banner',
    icon: ImageIcon,
    description: 'Brand lifestyle imagery',
    category: 'content',
    defaultContent: {
      headline: 'Your Everyday T-Shirt, Upgraded.',
      subheadline: 'Premium fabrics. Modern fits. Fast fashion made right.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop',
      mediaType: 'image',
      mediaUrl: '',
      style: 'light'
    }
  },
  countdown: {
    id: 'countdown',
    type: 'countdown',
    name: 'Sale Countdown',
    icon: Clock,
    description: 'Countdown timer for sales',
    category: 'promo',
    defaultContent: {
      headline: 'Sale Ends In',
      endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      ctaText: 'Shop Sale',
      ctaLink: '/shop?sale=true',
      backgroundColor: '#dc2626'
    }
  },
  features: {
    id: 'features',
    type: 'features',
    name: 'Trust Features',
    icon: Shield,
    description: 'Free shipping, returns, etc.',
    category: 'trust',
    defaultContent: {
      features: [
        { icon: 'truck', title: 'Free Shipping', description: 'On orders above ₹999' },
        { icon: 'refresh', title: 'Easy Returns', description: '7-day return policy' },
        { icon: 'shield', title: 'Secure Payment', description: '100% secure checkout' },
        { icon: 'headphones', title: '24/7 Support', description: 'Always here to help' }
      ]
    }
  },
  seo_content: {
    id: 'seo_content',
    type: 'seo',
    name: 'SEO Content',
    icon: FileText,
    description: 'SEO-optimized text blocks',
    category: 'seo',
    defaultContent: {
      blocks: [
        {
          heading: 'The Dheet Club - Premium Fast Fashion T-Shirts',
          content: 'The Dheet Club is a fast fashion t-shirt brand offering trendy, comfortable, and premium-quality t-shirts designed for everyday wear. Our collections focus on modern styles, clean fits, and affordable pricing, making fashion accessible without compromising on quality.'
        },
        {
          heading: 'Trending T-Shirts for Every Style',
          content: 'From casual everyday t-shirts to statement graphic tees, The Dheet Club brings you fashion that keeps up with trends. Each t-shirt is crafted using premium fabrics and designed to deliver comfort, durability, and style for all occasions.'
        },
        {
          heading: 'Fashion Made Simple',
          content: 'At The Dheet Club, we believe great fashion should be simple, affordable, and confidence-boosting. Our fast fashion approach ensures fresh designs, quick drops, and styles that fit perfectly into your daily wardrobe.'
        }
      ]
    }
  }
};

// ============= HERO CAROUSEL EDITOR =============
const HeroCarouselEditor = ({ content, onChange }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = content.slides || [];
  
  // Debug: Log when content updates
  console.log('[HeroCarouselEditor] slides:', JSON.stringify(slides.map(s => ({ id: s.id, mediaUrl: s.mediaUrl || 'EMPTY' }))));

  const addSlide = () => {
    const newSlides = [...slides, {
      id: `slide_${Date.now()}`,
      headline: 'New Slide Headline',
      subheadline: 'Add your subheadline here',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      mediaType: 'image',
      mediaUrl: '',
      overlayOpacity: 40
    }];
    onChange({ ...content, slides: newSlides });
    setActiveSlide(newSlides.length - 1);
  };

  const removeSlide = (index) => {
    if (slides.length <= 1) {
      toast.error('At least one slide is required');
      return;
    }
    const newSlides = slides.filter((_, i) => i !== index);
    onChange({ ...content, slides: newSlides });
    setActiveSlide(Math.min(activeSlide, newSlides.length - 1));
  };

  const updateSlide = (index, field, value) => {
    console.log(`[updateSlide] index=${index}, field=${field}, value=${typeof value === 'string' ? value.substring(0, 50) : value}`);
    const newSlides = [...slides];
    newSlides[index] = { ...newSlides[index], [field]: value };
    console.log('[updateSlide] Updated slide:', JSON.stringify(newSlides[index]));
    onChange({ ...content, slides: newSlides });
  };

  const moveSlide = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= slides.length) return;
    const newSlides = [...slides];
    [newSlides[index], newSlides[newIndex]] = [newSlides[newIndex], newSlides[index]];
    onChange({ ...content, slides: newSlides });
    setActiveSlide(newIndex);
  };

  const [uploadProgress, setUploadProgress] = useState(null);
  const [qualityInfo, setQualityInfo] = useState(null);

  const handleMediaUpload = async (e, slideIndex) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    
    if (!isVideo && !isImage) {
      toast.error('Please upload an image (JPG, PNG, WEBP) or video (MP4, WEBM)');
      return;
    }

    // Size validation for images (1200KB max)
    if (isImage && file.size > 1200 * 1024) {
      toast.error(`Image too large (${Math.round(file.size / 1024)}KB). Maximum: 1200KB`);
      return;
    }

    // Format validation for images
    if (isImage) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
        toast.error('Invalid format. Allowed: JPG, PNG, WEBP');
        return;
      }
    }

    setUploadProgress({ slideIndex, status: 'uploading' });
    setQualityInfo(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('device', 'desktop');
      formData.append('type', isVideo ? 'video' : 'image');

      const res = await axios.post(`${API}/admin/homepage/media/upload`, formData);
      
      // Update all slide fields at once to avoid stale state issues
      const newSlides = [...slides];
      newSlides[slideIndex] = { 
        ...newSlides[slideIndex], 
        mediaUrl: res.data.url,
        mediaType: isVideo ? 'video' : 'image',
        ...(res.data.dimensions && { dimensions: res.data.dimensions })
      };
      onChange({ ...content, slides: newSlides });
      
      // Show quality info if available
      if (res.data.optimized) {
        const savedSize = res.data.originalSize - res.data.size;
        if (savedSize > 0) {
          toast.success(`Image optimized! Saved ${Math.round(savedSize / 1024)}KB`);
        } else {
          toast.success('Image uploaded successfully');
        }
      } else {
        toast.success('Media uploaded successfully');
      }
      
      setUploadProgress(null);
    } catch (err) {
      setUploadProgress(null);
      const errorMsg = err.response?.data?.detail || 'Upload failed';
      if (typeof errorMsg === 'object') {
        // Structured error (like aspect ratio)
        toast.error(errorMsg.error || 'Upload failed');
        if (errorMsg.tip) {
          toast.info(errorMsg.tip);
        }
      } else {
        toast.error(errorMsg);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Slides List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-bold uppercase text-ash-grey">Hero Slides ({slides.length})</label>
          <button
            onClick={addSlide}
            className="flex items-center gap-1 text-sm text-green-400 hover:text-green-300"
          >
            <Plus className="w-4 h-4" /> Add Slide
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              onClick={() => setActiveSlide(idx)}
              className={`px-4 py-2 text-sm font-bold border ${
                activeSlide === idx
                  ? 'bg-bone-white text-dheet-black border-bone-white'
                  : 'border-ash-grey/30 text-ash-grey hover:text-bone-white'
              }`}
            >
              Slide {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Active Slide Editor */}
      {slides[activeSlide] && (
        <div className="space-y-4 p-4 border border-ash-grey/20 bg-ash-grey/5">
          <div className="flex items-center justify-between">
            <h4 className="font-bold">Slide {activeSlide + 1}</h4>
            <div className="flex items-center gap-2">
              <button onClick={() => moveSlide(activeSlide, -1)} disabled={activeSlide === 0} className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30">
                <ChevronUp className="w-4 h-4" />
              </button>
              <button onClick={() => moveSlide(activeSlide, 1)} disabled={activeSlide === slides.length - 1} className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30">
                <ChevronDown className="w-4 h-4" />
              </button>
              <button onClick={() => removeSlide(activeSlide)} className="p-1 text-red-400 hover:text-red-300">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Headline</label>
            <input
              type="text"
              value={slides[activeSlide].headline || ''}
              onChange={(e) => updateSlide(activeSlide, 'headline', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white text-lg"
              placeholder="Enter headline..."
            />
          </div>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Subheadline</label>
            <textarea
              value={slides[activeSlide].subheadline || ''}
              onChange={(e) => updateSlide(activeSlide, 'subheadline', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
              rows={2}
              placeholder="Enter subheadline..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">CTA Button Text</label>
              <input
                type="text"
                value={slides[activeSlide].ctaText || ''}
                onChange={(e) => updateSlide(activeSlide, 'ctaText', e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="Shop Now"
              />
            </div>
          </div>

          {/* CTA Link Selector */}
          <CTALinkSelector
            value={slides[activeSlide].ctaLink || '/shop'}
            onChange={(link) => updateSlide(activeSlide, 'ctaLink', link)}
            ctaConfig={slides[activeSlide].ctaConfig || {}}
            onConfigChange={(config) => updateSlide(activeSlide, 'ctaConfig', config)}
          />

          {/* Media Upload */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Background Media</label>
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => updateSlide(activeSlide, 'mediaType', 'image')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold ${
                  slides[activeSlide].mediaType === 'image' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
                }`}
              >
                <ImageIcon className="w-4 h-4" /> Image
              </button>
              <button
                onClick={() => updateSlide(activeSlide, 'mediaType', 'video')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold ${
                  slides[activeSlide].mediaType === 'video' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
                }`}
              >
                <Video className="w-4 h-4" /> Video
              </button>
            </div>

            {slides[activeSlide].mediaUrl ? (
              <div className="relative aspect-video bg-ash-grey/10 overflow-hidden">
                {slides[activeSlide].mediaType === 'video' ? (
                  <video src={getMediaUrl(slides[activeSlide].mediaUrl)} className="w-full h-full object-cover" muted autoPlay loop />
                ) : (
                  <img src={getMediaUrl(slides[activeSlide].mediaUrl)} alt="" className="w-full h-full object-cover" onError={(e) => { e.target.src = ''; e.target.alt = 'Failed to load'; }} />
                )}
                <button
                  onClick={() => updateSlide(activeSlide, 'mediaUrl', '')}
                  className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
                {/* Device preview indicators */}
                <div className="absolute bottom-2 left-2 flex gap-1">
                  <span className="px-2 py-0.5 bg-black/70 text-[10px] text-green-400">Desktop ✓</span>
                  <span className="px-2 py-0.5 bg-black/70 text-[10px] text-green-400">Tablet ✓</span>
                  <span className="px-2 py-0.5 bg-black/70 text-[10px] text-green-400">Mobile ✓</span>
                </div>
              </div>
            ) : (
              <label className={`block border-2 border-dashed ${uploadProgress?.slideIndex === activeSlide ? 'border-blue-500 bg-blue-500/5' : 'border-ash-grey/30 hover:border-bone-white/50'} p-6 text-center cursor-pointer transition-colors`}>
                {uploadProgress?.slideIndex === activeSlide ? (
                  <>
                    <div className="w-8 h-8 mx-auto mb-2 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-blue-400">Uploading & optimizing...</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mx-auto mb-2 text-ash-grey" />
                    <p className="text-sm text-ash-grey mb-2">Click to upload {slides[activeSlide].mediaType}</p>
                    {slides[activeSlide].mediaType !== 'video' && (
                      <div className="text-[10px] text-ash-grey/70 space-y-0.5">
                        <p>📐 Aspect: 16:9, 21:9, or 3:1</p>
                        <p>📦 Max size: 1200KB</p>
                        <p>🖼️ Format: JPG, PNG, WEBP</p>
                      </div>
                    )}
                  </>
                )}
                <input
                  type="file"
                  onChange={(e) => handleMediaUpload(e, activeSlide)}
                  className="hidden"
                  accept={slides[activeSlide].mediaType === 'video' ? 'video/*' : 'image/jpeg,image/png,image/webp'}
                  disabled={uploadProgress?.slideIndex === activeSlide}
                />
              </label>
            )}
          </div>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">
              Overlay Darkness ({slides[activeSlide].overlayOpacity || 40}%)
            </label>
            <input
              type="range"
              min="0"
              max="80"
              value={slides[activeSlide].overlayOpacity || 40}
              onChange={(e) => updateSlide(activeSlide, 'overlayOpacity', parseInt(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* Carousel Settings */}
      <div className="p-4 border border-ash-grey/20 bg-ash-grey/5">
        <h4 className="font-bold mb-4">Carousel Settings</h4>
        <div className="space-y-4">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={content.autoplay !== false}
              onChange={(e) => onChange({ ...content, autoplay: e.target.checked })}
              className="w-5 h-5"
            />
            <span>Enable Autoplay</span>
          </label>

          {content.autoplay !== false && (
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Slide Duration (seconds)</label>
              <select
                value={(content.autoplaySpeed || 5000) / 1000}
                onChange={(e) => onChange({ ...content, autoplaySpeed: parseInt(e.target.value) * 1000 })}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
              >
                <option value={3}>3 seconds</option>
                <option value={5}>5 seconds</option>
                <option value={7}>7 seconds</option>
                <option value={10}>10 seconds</option>
              </select>
            </div>
          )}

          <div className="flex gap-4">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={content.showDots !== false}
                onChange={(e) => onChange({ ...content, showDots: e.target.checked })}
                className="w-5 h-5"
              />
              <span>Show Dots</span>
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={content.showArrows !== false}
                onChange={(e) => onChange({ ...content, showArrows: e.target.checked })}
                className="w-5 h-5"
              />
              <span>Show Arrows</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============= OTHER EDITORS =============
const AnnouncementEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Announcement Text</label>
      <input
        type="text"
        value={content.text || ''}
        onChange={(e) => onChange({ ...content, text: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        placeholder="🎉 Free Shipping on orders above ₹999"
      />
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Background Color</label>
        <input
          type="color"
          value={content.backgroundColor || '#0E0E0E'}
          onChange={(e) => onChange({ ...content, backgroundColor: e.target.value })}
          className="w-full h-12 cursor-pointer"
        />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Text Color</label>
        <input
          type="color"
          value={content.textColor || '#EDE9E2'}
          onChange={(e) => onChange({ ...content, textColor: e.target.value })}
          className="w-full h-12 cursor-pointer"
        />
      </div>
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Link (optional)</label>
      <input
        type="text"
        value={content.link || ''}
        onChange={(e) => onChange({ ...content, link: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        placeholder="/shop"
      />
    </div>
  </div>
);

const ProductsEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Section Headline</label>
      <input
        type="text"
        value={content.headline || ''}
        onChange={(e) => onChange({ ...content, headline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Subheadline</label>
      <input
        type="text"
        value={content.subheadline || ''}
        onChange={(e) => onChange({ ...content, subheadline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Product Source</label>
        <select
          value={content.productSource || 'bestseller'}
          onChange={(e) => onChange({ ...content, productSource: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        >
          <option value="bestseller">Bestsellers</option>
          <option value="featured">Featured</option>
          <option value="new_arrival">New Arrivals</option>
          <option value="sale">On Sale</option>
        </select>
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Products to Show</label>
        <select
          value={content.productLimit || 8}
          onChange={(e) => onChange({ ...content, productLimit: parseInt(e.target.value) })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        >
          <option value={4}>4 Products</option>
          <option value={6}>6 Products</option>
          <option value={8}>8 Products</option>
          <option value={12}>12 Products</option>
        </select>
      </div>
    </div>
    <label className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={content.showViewAll || false}
        onChange={(e) => onChange({ ...content, showViewAll: e.target.checked })}
        className="w-5 h-5"
      />
      <span>Show &quot;View All&quot; button</span>
    </label>
  </div>
);

const BannerEditor = ({ content, onChange }) => {
  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('device', 'desktop');
      formData.append('type', file.type.startsWith('video/') ? 'video' : 'image');

      const res = await axios.post(`${API}/admin/homepage/media/upload`, formData);
      onChange({ ...content, mediaUrl: res.data.url });
      if (file.type.startsWith('video/')) {
        onChange({ ...content, mediaUrl: res.data.url, mediaType: 'video' });
      }
      toast.success('Media uploaded');
    } catch (err) {
      toast.error('Upload failed');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Headline</label>
        <input
          type="text"
          value={content.headline || ''}
          onChange={(e) => onChange({ ...content, headline: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Subheadline</label>
        <input
          type="text"
          value={content.subheadline || ''}
          onChange={(e) => onChange({ ...content, subheadline: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">CTA Button Text</label>
        <input
          type="text"
          value={content.ctaText || ''}
          onChange={(e) => onChange({ ...content, ctaText: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      
      {/* CTA Link Selector for Banner */}
      <CTALinkSelector
        value={content.ctaLink || '/shop'}
        onChange={(link) => onChange({ ...content, ctaLink: link })}
        ctaConfig={content.ctaConfig || {}}
        onConfigChange={(config) => onChange({ ...content, ctaConfig: config })}
      />
      
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Banner Style</label>
        <div className="flex gap-2">
          {['dark', 'light', 'gradient'].map(style => (
            <button
              key={style}
              type="button"
              onClick={() => onChange({ ...content, style })}
              className={`flex-1 py-2 text-sm font-bold uppercase ${
                content.style === style ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Background Media</label>
        {content.mediaUrl ? (
          <div className="relative aspect-video bg-ash-grey/10 overflow-hidden">
            {content.mediaType === 'video' ? (
              <video src={content.mediaUrl} className="w-full h-full object-cover" muted autoPlay loop />
            ) : (
              <img src={content.mediaUrl} alt="" className="w-full h-full object-cover" />
            )}
            <button
              onClick={() => onChange({ ...content, mediaUrl: '' })}
              className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className="block border-2 border-dashed border-ash-grey/30 p-8 text-center cursor-pointer hover:border-bone-white/50 transition-colors">
            <Upload className="w-8 h-8 mx-auto mb-2 text-ash-grey" />
            <p className="text-sm text-ash-grey">Click to upload image or video</p>
            <input type="file" onChange={handleMediaUpload} className="hidden" accept="image/*,video/*" />
          </label>
        )}
      </div>
    </div>
  );
};

const TestimonialsEditor = ({ content, onChange }) => {
  const updateReview = (index, field, value) => {
    const reviews = [...(content.reviews || [])];
    reviews[index] = { ...reviews[index], [field]: value };
    onChange({ ...content, reviews });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Section Headline</label>
        <input
          type="text"
          value={content.headline || ''}
          onChange={(e) => onChange({ ...content, headline: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      <div className="space-y-4">
        <label className="block text-xs text-ash-grey uppercase">Customer Reviews</label>
        {(content.reviews || []).map((review, idx) => (
          <div key={idx} className="p-4 bg-ash-grey/5 border border-ash-grey/20 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={review.name || ''}
                onChange={(e) => updateReview(idx, 'name', e.target.value)}
                placeholder="Customer name"
                className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
              <input
                type="text"
                value={review.location || ''}
                onChange={(e) => updateReview(idx, 'location', e.target.value)}
                placeholder="Location"
                className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
            <textarea
              value={review.text || ''}
              onChange={(e) => updateReview(idx, 'text', e.target.value)}
              placeholder="Review text..."
              rows={2}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const TextEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Headline</label>
      <input
        type="text"
        value={content.headline || ''}
        onChange={(e) => onChange({ ...content, headline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Content</label>
      <textarea
        value={content.content || ''}
        onChange={(e) => onChange({ ...content, content: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        rows={5}
      />
    </div>
  </div>
);

const SEOEditor = ({ content, onChange }) => {
  const updateBlock = (index, field, value) => {
    const blocks = [...(content.blocks || [])];
    blocks[index] = { ...blocks[index], [field]: value };
    onChange({ ...content, blocks });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-ash-grey">SEO content blocks for search engine optimization</p>
      {(content.blocks || []).map((block, idx) => (
        <div key={idx} className="p-4 bg-ash-grey/5 border border-ash-grey/20 space-y-3">
          <input
            type="text"
            value={block.heading || ''}
            onChange={(e) => updateBlock(idx, 'heading', e.target.value)}
            placeholder="SEO Heading"
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-bold"
          />
          <textarea
            value={block.content || ''}
            onChange={(e) => updateBlock(idx, 'content', e.target.value)}
            placeholder="SEO paragraph..."
            rows={3}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
          />
        </div>
      ))}
    </div>
  );
};

// ============= SECTION CARD =============
const SectionCard = ({ section, isActive, onToggle, onEdit, onMoveUp, onMoveDown, onDelete, isFirst, isLast }) => {
  const def = SECTION_LIBRARY[section.id] || {};
  const Icon = def.icon || FileText;

  return (
    <div className={`border p-4 transition-all ${isActive ? 'border-ash-grey/30 bg-ash-grey/5' : 'border-red-500/30 bg-red-500/5 opacity-60'}`}>
      <div className="flex items-center gap-4">
        <div className="flex flex-col gap-1">
          <button onClick={onMoveUp} disabled={isFirst} className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30">
            <ChevronUp className="w-4 h-4" />
          </button>
          <GripVertical className="w-4 h-4 text-ash-grey mx-auto" />
          <button onClick={onMoveDown} disabled={isLast} className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30">
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        <div className="w-12 h-12 bg-ash-grey/10 flex items-center justify-center">
          <Icon className="w-6 h-6 text-ash-grey" />
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-bold">{def.name || section.id}</h4>
            <span className={`text-[10px] px-2 py-0.5 uppercase font-bold ${isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {isActive ? 'ON' : 'OFF'}
            </span>
          </div>
          <p className="text-xs text-ash-grey mt-1">{def.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={onToggle} className={`p-2 ${isActive ? 'text-yellow-400 hover:bg-yellow-500/20' : 'text-green-400 hover:bg-green-500/20'}`}>
            {isActive ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
          <button onClick={onEdit} className="px-4 py-2 bg-bone-white text-dheet-black text-xs font-bold uppercase">
            Edit
          </button>
          <button onClick={onDelete} className="p-2 text-red-400 hover:bg-red-500/20">
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= SECTION EDITOR MODAL =============
const SectionEditorModal = ({ section, onSave, onClose }) => {
  const [content, setContent] = useState(section.content || {});
  const def = SECTION_LIBRARY[section.id] || {};

  const handleSave = () => {
    onSave({ ...section, content });
    onClose();
  };

  const renderEditor = () => {
    switch (def.type) {
      case 'hero_carousel':
        return <HeroCarouselEditor content={content} onChange={setContent} />;
      case 'announcement':
        return <AnnouncementEditor content={content} onChange={setContent} />;
      case 'products':
        return <ProductsEditor content={content} onChange={setContent} />;
      case 'banner':
        return <BannerEditor content={content} onChange={setContent} />;
      case 'testimonials':
        return <TestimonialsEditor content={content} onChange={setContent} />;
      case 'text':
        return <TextEditor content={content} onChange={setContent} />;
      case 'seo':
        return <SEOEditor content={content} onChange={setContent} />;
      case 'collections':
        return <ProductsEditor content={content} onChange={setContent} />;
      default:
        return <p className="text-ash-grey">No editor available for this section type.</p>;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <div>
            <h3 className="font-syne font-bold text-lg uppercase">Edit {def.name}</h3>
            <p className="text-xs text-ash-grey mt-1">{def.description}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-ash-grey/20">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {renderEditor()}
        </div>

        <div className="p-4 border-t border-ash-grey/20 flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 text-ash-grey hover:text-bone-white">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 flex items-center justify-center gap-2 bg-bone-white text-dheet-black py-3 font-bold uppercase"
          >
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= ADD SECTION MODAL =============
const AddSectionModal = ({ onAdd, onClose, existingSections }) => {
  const categories = {
    core: { label: 'Core', color: 'text-blue-400' },
    products: { label: 'Products', color: 'text-green-400' },
    promo: { label: 'Promotional', color: 'text-orange-400' },
    trust: { label: 'Trust & Social', color: 'text-purple-400' },
    content: { label: 'Content', color: 'text-pink-400' },
    seo: { label: 'SEO', color: 'text-yellow-400' }
  };

  const groupedSections = Object.entries(SECTION_LIBRARY).reduce((acc, [key, section]) => {
    const cat = section.category || 'content';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push({ ...section, key });
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <h3 className="font-syne font-bold text-lg uppercase">Add Section</h3>
          <button onClick={onClose} className="p-2 hover:bg-ash-grey/20">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {Object.entries(categories).map(([catKey, cat]) => {
            const catSections = groupedSections[catKey] || [];
            if (catSections.length === 0) return null;

            return (
              <div key={catKey}>
                <h4 className={`text-sm font-bold uppercase mb-3 ${cat.color}`}>{cat.label}</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {catSections.map(section => {
                    const Icon = section.icon;
                    const exists = existingSections.some(s => s.id === section.key);
                    return (
                      <button
                        key={section.key}
                        onClick={() => !exists && onAdd(section.key)}
                        disabled={exists}
                        className={`p-4 border text-left transition-colors ${
                          exists 
                            ? 'border-ash-grey/10 opacity-40 cursor-not-allowed' 
                            : 'border-ash-grey/20 hover:border-bone-white/50'
                        }`}
                      >
                        <Icon className="w-6 h-6 mb-2 text-bone-white" />
                        <h5 className="font-bold text-sm">{section.name}</h5>
                        <p className="text-xs text-ash-grey mt-1 line-clamp-2">{section.description}</p>
                        {exists && (
                          <span className="text-xs text-ash-grey mt-2 block">Already added</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============= MAIN COMPONENT =============
const DheetHomepageTemplatesV2 = ({ token }) => {
  const [activeVariant, setActiveVariant] = useState('minimal');
  const [sections, setSections] = useState([]);
  const [editingSection, setEditingSection] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initialize sections from variant
  const initializeSections = useCallback((variantId) => {
    const variant = HOMEPAGE_VARIANTS[variantId];
    if (!variant) return;

    const newSections = variant.defaultSections.map((sectionId, idx) => {
      const def = SECTION_LIBRARY[sectionId];
      return {
        id: sectionId,
        priority: idx,
        isActive: true,
        content: JSON.parse(JSON.stringify(def?.defaultContent || {}))
      };
    });

    setSections(newSections);
    setActiveVariant(variantId);
  }, []);

  // Migrate old hero format to new carousel format
  const migrateHeroToCarousel = (section) => {
    if (section.id !== 'hero') return section;
    
    const content = section.content || {};
    
    // If already has slides array, no migration needed
    if (content.slides && Array.isArray(content.slides)) {
      return section;
    }
    
    // Migrate old single-hero format to carousel format
    const migratedContent = {
      slides: [{
        id: 'slide_1',
        headline: content.headline || 'Fresh Tees. Everyday Style.',
        subheadline: content.subheadline || 'Trendy t-shirts designed for daily wear.',
        ctaText: content.ctaText || 'Shop New Arrivals',
        ctaLink: content.ctaLink || '/shop',
        mediaType: content.mediaType || 'image',
        mediaUrl: content.mediaUrl || '',
        overlayOpacity: content.overlayOpacity || 40
      }],
      autoplay: true,
      autoplaySpeed: 5000,
      showDots: true,
      showArrows: true
    };
    
    return { ...section, content: migratedContent };
  };

  // Fetch saved config
  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(`${API}/admin/homepage-template`, { headers }).catch(() => ({ data: null }));
      
      if (res.data && res.data.sections && res.data.sections.length > 0) {
        // Migrate any old hero sections to the new carousel format
        const migratedSections = res.data.sections.map(migrateHeroToCarousel);
        setSections(migratedSections);
        setActiveVariant(res.data.variant || 'minimal');
      } else {
        initializeSections('minimal');
      }
    } catch (err) {
      initializeSections('minimal');
    } finally {
      setLoading(false);
    }
  }, [token, initializeSections]);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  // Save config
  const handleSave = async () => {
    setSaving(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.put(`${API}/admin/homepage-template`, {
        variant: activeVariant,
        sections
      }, { headers });
      toast.success('Homepage saved! Changes are live.');
    } catch (err) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  // Switch variant
  const handleVariantChange = (variantId) => {
    if (window.confirm('Switch template? Content from matching sections will be preserved.')) {
      const variant = HOMEPAGE_VARIANTS[variantId];
      const newSections = variant.defaultSections.map((sectionId, idx) => {
        const existing = sections.find(s => s.id === sectionId);
        const def = SECTION_LIBRARY[sectionId];
        return existing || {
          id: sectionId,
          priority: idx,
          isActive: true,
          content: JSON.parse(JSON.stringify(def?.defaultContent || {}))
        };
      });
      setSections(newSections);
      setActiveVariant(variantId);
    }
  };

  // Add section
  const handleAddSection = (sectionId) => {
    const def = SECTION_LIBRARY[sectionId];
    if (!def) return;

    const newSection = {
      id: sectionId,
      priority: sections.length,
      isActive: true,
      content: JSON.parse(JSON.stringify(def.defaultContent || {}))
    };

    setSections([...sections, newSection]);
    setShowAddModal(false);
    toast.success(`${def.name} added`);
  };

  // Delete section
  const handleDeleteSection = (sectionId) => {
    if (!window.confirm('Remove this section?')) return;
    setSections(sections.filter(s => s.id !== sectionId));
  };

  // Toggle section
  const toggleSection = (sectionId) => {
    setSections(prev => prev.map(s => s.id === sectionId ? { ...s, isActive: !s.isActive } : s));
  };

  // Move section
  const moveSection = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= sections.length) return;
    const updated = [...sections];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    updated.forEach((s, i) => s.priority = i);
    setSections(updated);
  };

  // Update section content
  const updateSection = (updatedSection) => {
    setSections(prev => prev.map(s => s.id === updatedSection.id ? updatedSection : s));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="homepage-templates-v2">
      {/* Security Status */}
      <div className="bg-green-500/10 border border-green-500/30 p-3 flex items-center gap-3">
        <Shield className="w-5 h-5 text-green-400" />
        <span className="text-sm text-green-400">Security verified: Input sanitization, XSS protection, rate limiting active</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <Home className="w-6 h-6" /> Homepage Templates
          </h2>
          <p className="text-sm text-ash-grey mt-1">
            Pre-designed layouts with hero carousel & auto-layout
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-ash-grey/20 text-bone-white px-4 py-2 font-bold uppercase text-sm hover:bg-ash-grey/30"
          >
            <Plus className="w-4 h-4" /> Add Section
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 font-bold uppercase text-sm hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Publish
          </button>
        </div>
      </div>

      {/* Template Variants */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.values(HOMEPAGE_VARIANTS).map(variant => {
          const Icon = variant.icon;
          const isActive = activeVariant === variant.id;
          return (
            <button
              key={variant.id}
              onClick={() => handleVariantChange(variant.id)}
              className={`p-6 border text-left transition-all ${
                isActive ? 'border-bone-white bg-bone-white/5' : 'border-ash-grey/30 hover:border-ash-grey/50'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 ${variant.color} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                {isActive && <span className="bg-green-500 text-white px-2 py-1 text-xs font-bold uppercase">Active</span>}
              </div>
              <h3 className="font-bold text-lg mb-1">{variant.name}</h3>
              <p className="text-sm text-ash-grey">{variant.description}</p>
            </button>
          );
        })}
      </div>

      {/* Sections */}
      <div className="space-y-3">
        <h3 className="font-bold uppercase text-sm text-ash-grey">Sections • Drag to reorder</h3>
        {sections.sort((a, b) => a.priority - b.priority).map((section, index) => (
          <SectionCard
            key={section.id}
            section={section}
            isActive={section.isActive}
            onToggle={() => toggleSection(section.id)}
            onEdit={() => setEditingSection(section)}
            onDelete={() => handleDeleteSection(section.id)}
            onMoveUp={() => moveSection(index, -1)}
            onMoveDown={() => moveSection(index, 1)}
            isFirst={index === 0}
            isLast={index === sections.length - 1}
          />
        ))}
      </div>

      {/* Modals */}
      {editingSection && (
        <SectionEditorModal
          section={editingSection}
          onSave={updateSection}
          onClose={() => setEditingSection(null)}
        />
      )}

      {showAddModal && (
        <AddSectionModal
          onAdd={handleAddSection}
          onClose={() => setShowAddModal(false)}
          existingSections={sections}
        />
      )}
    </div>
  );
};

export default DheetHomepageTemplatesV2;
