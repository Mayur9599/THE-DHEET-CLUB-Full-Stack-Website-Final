/**
 * DHEET CLUB HOMEPAGE RENDERER
 * ============================
 * Renders the pre-designed homepage templates
 * Auto-layout, fully responsive, SEO-optimized
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { HomeSEO } from '../components/SEO';
import { Star, ChevronRight, Quote } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= HERO SECTION =============
const HeroSection = ({ content }) => {
  if (!content) return null;
  
  return (
    <section className="relative min-h-[85vh] md:min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Background */}
      {content.mediaUrl ? (
        content.mediaType === 'video' ? (
          <video
            src={content.mediaUrl}
            className="absolute inset-0 w-full h-full object-cover"
            autoPlay muted loop playsInline
          />
        ) : (
          <img
            src={content.mediaUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        )
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-dheet-black via-[#1a1a1a] to-dheet-black" />
      )}
      
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black" 
        style={{ opacity: (content.overlayOpacity || 40) / 100 }}
      />
      
      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
        <h1 className="font-syne font-bold text-4xl sm:text-5xl md:text-6xl lg:text-7xl uppercase tracking-tight text-bone-white mb-6 leading-[0.95]">
          {content.headline || 'Fresh Tees. Everyday Style.'}
        </h1>
        <p className="font-manrope text-base sm:text-lg md:text-xl text-bone-white/70 mb-10 max-w-2xl mx-auto leading-relaxed">
          {content.subheadline || 'Trendy t-shirts designed for daily wear, premium comfort, and effortless style.'}
        </p>
        {content.ctaText && (
          <Link
            to={content.ctaLink || '/shop'}
            className="inline-block bg-bone-white text-dheet-black px-10 py-4 font-bold uppercase tracking-widest text-sm hover:bg-sand-beige transition-colors"
          >
            {content.ctaText}
          </Link>
        )}
      </div>
      
      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-bone-white/30 rounded-full flex items-start justify-center p-2">
          <div className="w-1.5 h-3 bg-bone-white/50 rounded-full animate-pulse" />
        </div>
      </div>
    </section>
  );
};

// ============= PRODUCTS SECTION =============
const ProductsSection = ({ content, products }) => {
  if (!content) return null;
  
  // Filter products based on source
  const getFilteredProducts = () => {
    let filtered = [...products];
    switch (content.productSource) {
      case 'bestseller':
        filtered = filtered.filter(p => p.bestseller);
        break;
      case 'featured':
        filtered = filtered.filter(p => p.featured);
        break;
      case 'new_arrival':
        filtered = filtered.filter(p => p.new_arrival);
        break;
      case 'sale':
        filtered = filtered.filter(p => p.sale_price);
        break;
      default:
        break;
    }
    return filtered.slice(0, content.productLimit || 8);
  };
  
  const displayProducts = getFilteredProducts();
  
  if (displayProducts.length === 0) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-bone-white">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <h2 className="font-syne font-bold text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight text-dheet-black mb-4">
            {content.headline || 'Bestsellers'}
          </h2>
          {content.subheadline && (
            <p className="font-manrope text-ash-grey uppercase tracking-widest text-sm">
              {content.subheadline}
            </p>
          )}
        </div>
        
        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 gap-y-8 md:gap-y-12">
          {displayProducts.map((product) => (
            <Link to={`/product/${product.id}`} key={product.id} className="group">
              <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/30 mb-4">
                {product.images?.[0] && (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                )}
                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-2">
                  {product.bestseller && (
                    <span className="bg-yellow-500 text-dheet-black px-2 py-1 text-[10px] uppercase tracking-widest font-bold">
                      Bestseller
                    </span>
                  )}
                  {product.new_arrival && (
                    <span className="bg-green-500 text-white px-2 py-1 text-[10px] uppercase tracking-widest font-bold">
                      New
                    </span>
                  )}
                  {product.sale_price && (
                    <span className="bg-red-500 text-white px-2 py-1 text-[10px] uppercase tracking-widest font-bold">
                      Sale
                    </span>
                  )}
                </div>
                {/* Quick view overlay */}
                <div className="absolute inset-0 bg-dheet-black/0 group-hover:bg-dheet-black/10 transition-colors duration-300" />
              </div>
              <div className="space-y-2">
                <h3 className="font-syne font-bold text-sm md:text-base uppercase tracking-tight text-dheet-black line-clamp-2">
                  {product.name}
                </h3>
                <p className="text-xs uppercase tracking-widest text-ash-grey">
                  {product.collection}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-base md:text-lg font-bold text-dheet-black">
                    ₹{product.sale_price || product.price}
                  </span>
                  {product.sale_price && (
                    <span className="text-sm text-ash-grey line-through">
                      ₹{product.price}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
        
        {/* View All */}
        {content.showViewAll && (
          <div className="text-center mt-12">
            <Link
              to={content.viewAllLink || '/shop'}
              className="inline-flex items-center gap-2 border-2 border-dheet-black text-dheet-black px-8 py-3 font-bold uppercase tracking-widest text-sm hover:bg-dheet-black hover:text-bone-white transition-colors"
            >
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

// ============= BANNER SECTION =============
const BannerSection = ({ content }) => {
  if (!content) return null;
  
  const isDark = content.style === 'dark';
  const isGradient = content.style === 'gradient';
  
  return (
    <section className={`relative py-20 md:py-32 px-4 md:px-8 overflow-hidden ${
      isDark ? 'bg-dheet-black' : isGradient ? 'bg-gradient-to-r from-dheet-black via-[#2a2a2a] to-dheet-black' : 'bg-sand-beige'
    }`}>
      {/* Background Media */}
      {content.mediaUrl && (
        <>
          {content.mediaType === 'video' ? (
            <video
              src={content.mediaUrl}
              className="absolute inset-0 w-full h-full object-cover opacity-40"
              autoPlay muted loop playsInline
            />
          ) : (
            <img
              src={content.mediaUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
          )}
          <div className="absolute inset-0 bg-black/50" />
        </>
      )}
      
      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <h2 className={`font-syne font-bold text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight mb-6 ${
          isDark || isGradient || content.mediaUrl ? 'text-bone-white' : 'text-dheet-black'
        }`}>
          {content.headline || 'Wear More. Spend Less.'}
        </h2>
        {content.subheadline && (
          <p className={`font-manrope text-lg md:text-xl mb-10 ${
            isDark || isGradient || content.mediaUrl ? 'text-bone-white/70' : 'text-ash-grey'
          }`}>
            {content.subheadline}
          </p>
        )}
        {content.ctaText && (
          <Link
            to={content.ctaLink || '/shop'}
            className={`inline-block px-10 py-4 font-bold uppercase tracking-widest text-sm transition-colors ${
              isDark || isGradient || content.mediaUrl
                ? 'bg-bone-white text-dheet-black hover:bg-sand-beige'
                : 'bg-dheet-black text-bone-white hover:bg-ash-grey'
            }`}
          >
            {content.ctaText}
          </Link>
        )}
      </div>
    </section>
  );
};

// ============= TESTIMONIALS SECTION =============
const TestimonialsSection = ({ content }) => {
  if (!content || !content.reviews?.length) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-[#f8f7f4]">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <h2 className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight text-dheet-black mb-4">
            {content.headline || 'What Our Customers Say'}
          </h2>
        </div>
        
        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {content.reviews.map((review, idx) => (
            <div key={idx} className="bg-white p-8 shadow-sm">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(review.rating || 5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <Quote className="w-8 h-8 text-dheet-black/10 mb-4" />
              <p className="text-dheet-black mb-6 leading-relaxed">
                "{review.text}"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-dheet-black text-bone-white rounded-full flex items-center justify-center font-bold">
                  {review.name?.charAt(0) || 'A'}
                </div>
                <div>
                  <p className="font-bold text-dheet-black">{review.name}</p>
                  <p className="text-xs text-ash-grey">{review.location}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ============= TEXT/ABOUT SECTION =============
const TextSection = ({ content }) => {
  if (!content) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-bone-white">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight text-dheet-black mb-8">
          {content.headline || 'About Us'}
        </h2>
        <p className="font-manrope text-lg text-ash-grey leading-relaxed">
          {content.content}
        </p>
      </div>
    </section>
  );
};

// ============= SEO CONTENT SECTION =============
const SEOSection = ({ content }) => {
  if (!content || !content.blocks?.length) return null;
  
  return (
    <section className="py-16 md:py-20 px-4 md:px-8 bg-[#f8f7f4] border-t border-ash-grey/10">
      <div className="max-w-4xl mx-auto space-y-10">
        {content.blocks.map((block, idx) => (
          <div key={idx}>
            <h3 className="font-syne font-bold text-xl md:text-2xl uppercase tracking-tight text-dheet-black mb-4">
              {block.heading}
            </h3>
            <p className="text-ash-grey leading-relaxed">
              {block.content}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

// ============= COLLECTIONS SECTION =============
const CollectionsSection = ({ content, collections }) => {
  if (!collections?.length) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-bone-white">
      <div className="max-w-[1400px] mx-auto">
        <div className="text-center mb-12">
          <h2 className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight text-dheet-black mb-4">
            {content?.headline || 'Shop by Collection'}
          </h2>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {collections.slice(0, 8).map((collection) => (
            <Link 
              to={`/shop?collection=${collection.slug || collection.name}`} 
              key={collection.id || collection.name}
              className="group relative aspect-square overflow-hidden bg-sand-beige/30"
            >
              {collection.image && (
                <img
                  src={collection.image}
                  alt={collection.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-dheet-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="font-syne font-bold text-lg uppercase text-bone-white">
                  {collection.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

// ============= SECTION RENDERER =============
const SectionRenderer = ({ section, products, collections }) => {
  const def = {
    hero: HeroSection,
    products: ProductsSection,
    banner: BannerSection,
    testimonials: TestimonialsSection,
    text: TextSection,
    seo: SEOSection,
    collections: CollectionsSection
  };
  
  // Map section ID to type
  const typeMap = {
    hero: 'hero',
    bestsellers: 'products',
    trending: 'products',
    promo_banner: 'banner',
    lifestyle_banner: 'banner',
    testimonials: 'testimonials',
    about_brand: 'text',
    seo_content: 'seo',
    collections: 'collections'
  };
  
  const type = typeMap[section.id] || section.id;
  const Component = def[type];
  
  if (!Component) return null;
  
  return (
    <Component 
      content={section.content} 
      products={products}
      collections={collections}
    />
  );
};

// ============= MAIN HOME COMPONENT =============
const DheetHome = () => {
  const [config, setConfig] = useState(null);
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [configRes, productsRes, collectionsRes] = await Promise.all([
        axios.get(`${API}/homepage-template`).catch(() => ({ data: null })),
        axios.get(`${API}/products`).catch(() => ({ data: [] })),
        axios.get(`${API}/collections`).catch(() => ({ data: [] }))
      ]);
      
      setConfig(configRes.data);
      setProducts(productsRes.data || []);
      setCollections(collectionsRes.data || []);
    } catch (error) {
      console.error('Failed to fetch homepage data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-dheet-black"></div>
      </div>
    );
  }

  // Default content if no config exists
  if (!config || !config.sections?.length) {
    return (
      <>
        <HomeSEO />
        <div className="min-h-screen bg-bone-white" data-testid="dheet-home">
          <HeroSection content={{
            headline: 'Fresh Tees. Everyday Style.',
            subheadline: 'Trendy t-shirts designed for daily wear, premium comfort, and effortless style.',
            ctaText: 'Shop Now',
            ctaLink: '/shop',
            overlayOpacity: 40
          }} />
          <ProductsSection 
            content={{ headline: 'Bestsellers', subheadline: 'Most loved by our customers', productSource: 'bestseller', productLimit: 8, showViewAll: true }}
            products={products}
          />
          <SEOSection content={{
            blocks: [
              { heading: 'The Dheet Club - Premium Fast Fashion T-Shirts', content: 'The Dheet Club is a fast fashion t-shirt brand offering trendy, comfortable, and premium-quality t-shirts designed for everyday wear.' },
              { heading: 'Fashion Made Simple', content: 'At The Dheet Club, we believe great fashion should be simple, affordable, and confidence-boosting.' }
            ]
          }} />
        </div>
      </>
    );
  }

  return (
    <>
      <HomeSEO />
      <div className="min-h-screen bg-bone-white" data-testid="dheet-home">
        {config.sections
          .filter(s => s.isActive)
          .sort((a, b) => (a.priority || 0) - (b.priority || 0))
          .map((section) => (
            <SectionRenderer
              key={section.id}
              section={section}
              products={products}
              collections={collections}
            />
          ))}
      </div>
    </>
  );
};

export default DheetHome;
