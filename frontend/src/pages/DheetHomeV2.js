/**
 * DHEET CLUB HOMEPAGE V2
 * ======================
 * With Hero Carousel, Auto-responsive sections, Security-compliant
 */
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { HomeSEO } from '../components/SEO';
import { Star, ChevronRight, ChevronLeft, Quote, Truck, RefreshCw as RefreshIcon, Shield, Headphones } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const API_BASE = process.env.REACT_APP_BACKEND_URL;

// Fallback gradient for hero when no image
const HERO_FALLBACK_GRADIENT = 'linear-gradient(135deg, #0E0E0E 0%, #1a1a1a 50%, #0E0E0E 100%)';

// Helper to get full media URL with cache busting for fresh uploads
const getHeroMediaUrl = (url) => {
  if (!url) return '';
  const fullUrl = url.startsWith('/api') ? `${API_BASE}${url}` : url;
  return fullUrl;
};

// ============= HERO CAROUSEL =============
const HeroCarousel = ({ content }) => {
  // Support both old format (direct props) and new format (slides array)
  const slides = content?.slides && Array.isArray(content.slides) && content.slides.length > 0
    ? content.slides
    : [{
        id: 'slide_1',
        headline: content?.headline || 'Fresh Tees. Everyday Style.',
        subheadline: content?.subheadline || 'Trendy t-shirts designed for daily wear.',
        ctaText: content?.ctaText || 'Shop New Arrivals',
        ctaLink: content?.ctaLink || '/shop',
        mediaType: content?.mediaType || 'image',
        mediaUrl: content?.mediaUrl || '',
        overlayOpacity: content?.overlayOpacity || 40
      }];
  
  const [current, setCurrent] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(content?.autoplay !== false);
  const [imageLoadStates, setImageLoadStates] = useState({});
  const intervalRef = useRef(null);

  const goToSlide = useCallback((index) => {
    setCurrent(index);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  // Autoplay
  useEffect(() => {
    if (isAutoplay && slides.length > 1) {
      intervalRef.current = setInterval(nextSlide, content?.autoplaySpeed || 5000);
      return () => clearInterval(intervalRef.current);
    }
  }, [isAutoplay, nextSlide, content?.autoplaySpeed, slides.length]);

  // Preload next slide image for smooth transitions
  useEffect(() => {
    const nextIndex = (current + 1) % slides.length;
    const nextSlide = slides[nextIndex];
    if (nextSlide?.mediaUrl && nextSlide.mediaType !== 'video') {
      const img = new Image();
      img.src = getHeroMediaUrl(nextSlide.mediaUrl);
    }
  }, [current, slides]);

  // Pause on hover
  const handleMouseEnter = () => setIsAutoplay(false);
  const handleMouseLeave = () => setIsAutoplay(content?.autoplay !== false);

  // Touch/swipe support
  const touchStartX = useRef(0);
  const handleTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) diff > 0 ? nextSlide() : prevSlide();
  };

  // Image load handlers
  const handleImageLoad = (slideId) => {
    setImageLoadStates(prev => ({ ...prev, [slideId]: 'loaded' }));
  };

  const handleImageError = (slideId) => {
    console.warn(`Hero image failed to load for slide: ${slideId}`);
    setImageLoadStates(prev => ({ ...prev, [slideId]: 'error' }));
  };

  if (slides.length === 0) return null;

  const slide = slides[current] || slides[0];
  const mediaUrl = getHeroMediaUrl(slide.mediaUrl);
  const imageState = imageLoadStates[slide.id];
  const showFallback = !slide.mediaUrl || imageState === 'error';

  return (
    <section 
      className="relative min-h-[70vh] sm:min-h-[80vh] md:min-h-[85vh] lg:min-h-[90vh] flex items-center justify-center overflow-hidden"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      data-testid="hero-carousel"
    >
      {/* Background - Always render fallback, layer image on top */}
      <div 
        className="absolute inset-0 z-0"
        style={{ background: HERO_FALLBACK_GRADIENT }}
      />
      
      {/* Hero Image/Video - Layered on top of fallback */}
      {slide.mediaUrl && !showFallback && (
        slide.mediaType === 'video' ? (
          <video
            key={`video-${slide.id}-${slide.mediaUrl}`}
            src={mediaUrl}
            className="absolute inset-0 w-full h-full object-cover z-[1]"
            style={{ objectPosition: 'center center' }}
            autoPlay 
            muted 
            loop 
            playsInline
            onError={() => handleImageError(slide.id)}
          />
        ) : (
          <picture className="absolute inset-0 z-[1]">
            {/* Responsive image with proper sizing */}
            <img
              key={`img-${slide.id}-${slide.mediaUrl}`}
              src={mediaUrl}
              alt={slide.headline || 'Hero image'}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ objectPosition: 'center center' }}
              loading={current === 0 ? 'eager' : 'lazy'}
              fetchPriority={current === 0 ? 'high' : 'auto'}
              decoding="async"
              onLoad={() => handleImageLoad(slide.id)}
              onError={() => handleImageError(slide.id)}
            />
          </picture>
        )
      )}
      
      {/* Overlay - Always visible for text readability */}
      <div 
        className="absolute inset-0 bg-black z-[2]" 
        style={{ opacity: (slide.overlayOpacity || 40) / 100 }}
      />
      
      {/* Content - Above overlay */}
      <div className="relative z-10 text-center px-4 sm:px-6 max-w-4xl mx-auto">
        <h1 
          className="font-syne font-bold text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl uppercase tracking-tight text-bone-white mb-4 sm:mb-6 leading-[0.95] animate-fade-in"
          key={`h-${current}`}
        >
          {slide.headline || 'Fresh Tees. Everyday Style.'}
        </h1>
        <p 
          className="font-manrope text-sm sm:text-base md:text-lg lg:text-xl text-bone-white/70 mb-6 sm:mb-8 md:mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-in-delay"
          key={`p-${current}`}
        >
          {slide.subheadline || 'Trendy t-shirts designed for daily wear, premium comfort, and effortless style.'}
        </p>
        {slide.ctaText && (
          <Link
            to={slide.ctaLink || '/shop'}
            className="inline-block bg-bone-white text-dheet-black px-6 sm:px-8 md:px-10 py-3 sm:py-4 font-bold uppercase tracking-widest text-xs sm:text-sm hover:bg-sand-beige transition-colors animate-fade-in-delay-2"
          >
            {slide.ctaText}
          </Link>
        )}
      </div>

      {/* Navigation Arrows */}
      {slides.length > 1 && content?.showArrows !== false && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 p-3 bg-bone-white/10 hover:bg-bone-white/20 transition-colors z-20"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-6 h-6 text-bone-white" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 p-3 bg-bone-white/10 hover:bg-bone-white/20 transition-colors z-20"
            aria-label="Next slide"
          >
            <ChevronRight className="w-6 h-6 text-bone-white" />
          </button>
        </>
      )}

      {/* Dots */}
      {slides.length > 1 && content?.showDots !== false && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goToSlide(idx)}
              className={`w-3 h-3 rounded-full transition-all ${
                idx === current ? 'bg-bone-white w-8' : 'bg-bone-white/40 hover:bg-bone-white/60'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

// ============= ANNOUNCEMENT STRIP =============
const AnnouncementStrip = ({ content }) => {
  if (!content?.enabled) return null;
  
  const Component = content.link ? Link : 'div';
  const props = content.link ? { to: content.link } : {};

  return (
    <Component
      {...props}
      className="block w-full py-3 px-4 text-center text-sm font-medium"
      style={{ backgroundColor: content.backgroundColor || '#0E0E0E', color: content.textColor || '#EDE9E2' }}
    >
      {content.text}
    </Component>
  );
};

// ============= PRODUCTS SECTION =============
const ProductsSection = ({ content, products }) => {
  if (!content) return null;
  
  const getFilteredProducts = () => {
    let filtered = [...products];
    switch (content.productSource) {
      case 'bestseller': filtered = filtered.filter(p => p.bestseller); break;
      case 'featured': filtered = filtered.filter(p => p.featured); break;
      case 'new_arrival': filtered = filtered.filter(p => p.new_arrival); break;
      case 'sale': filtered = filtered.filter(p => p.sale_price); break;
      default: break;
    }
    return filtered.slice(0, content.productLimit || 8);
  };
  
  const displayProducts = getFilteredProducts();
  if (displayProducts.length === 0) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-bone-white">
      <div className="max-w-[1400px] mx-auto">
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
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-syne font-bold text-sm md:text-base uppercase tracking-tight text-dheet-black line-clamp-2">
                  {product.name}
                </h3>
                <p className="text-xs uppercase tracking-widest text-ash-grey">{product.collection}</p>
                <div className="flex items-center gap-2">
                  <span className="text-base md:text-lg font-bold text-dheet-black">
                    ₹{product.sale_price || product.price}
                  </span>
                  {product.sale_price && (
                    <span className="text-sm text-ash-grey line-through">₹{product.price}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
        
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
      {content.mediaUrl && (
        <>
          {content.mediaType === 'video' ? (
            <video src={content.mediaUrl} className="absolute inset-0 w-full h-full object-cover opacity-40" autoPlay muted loop playsInline />
          ) : (
            <img src={content.mediaUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-40" />
          )}
          <div className="absolute inset-0 bg-black/50" />
        </>
      )}
      
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <h2 className={`font-syne font-bold text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight mb-6 ${
          isDark || isGradient || content.mediaUrl ? 'text-bone-white' : 'text-dheet-black'
        }`}>
          {content.headline}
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
  if (!content?.reviews?.length) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-[#f8f7f4]">
      <div className="max-w-[1400px] mx-auto">
        <div className="text-center mb-12 md:mb-16">
          <h2 className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight text-dheet-black mb-4">
            {content.headline || 'What Our Customers Say'}
          </h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {content.reviews.map((review, idx) => (
            <div key={idx} className="bg-white p-8 shadow-sm">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(review.rating || 5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <Quote className="w-8 h-8 text-dheet-black/10 mb-4" />
              <p className="text-dheet-black mb-6 leading-relaxed">"{review.text}"</p>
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

// ============= TEXT SECTION =============
const TextSection = ({ content }) => {
  if (!content) return null;
  
  return (
    <section className="py-16 md:py-24 px-4 md:px-8 bg-bone-white">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight text-dheet-black mb-8">
          {content.headline}
        </h2>
        <p className="font-manrope text-lg text-ash-grey leading-relaxed">
          {content.content}
        </p>
      </div>
    </section>
  );
};

// ============= FEATURES SECTION =============
const FeaturesSection = ({ content }) => {
  const iconMap = {
    truck: Truck,
    refresh: RefreshIcon,
    shield: Shield,
    headphones: Headphones
  };

  if (!content?.features?.length) return null;

  return (
    <section className="py-12 px-4 md:px-8 bg-[#f8f7f4] border-y border-ash-grey/10">
      <div className="max-w-[1400px] mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {content.features.map((feature, idx) => {
            const Icon = iconMap[feature.icon] || Shield;
            return (
              <div key={idx} className="text-center">
                <Icon className="w-8 h-8 mx-auto mb-3 text-dheet-black" />
                <h3 className="font-bold text-sm uppercase mb-1">{feature.title}</h3>
                <p className="text-xs text-ash-grey">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ============= SEO SECTION =============
const SEOSection = ({ content }) => {
  if (!content?.blocks?.length) return null;
  
  return (
    <section className="py-16 md:py-20 px-4 md:px-8 bg-[#f8f7f4] border-t border-ash-grey/10">
      <div className="max-w-4xl mx-auto space-y-10">
        {content.blocks.map((block, idx) => (
          <div key={idx}>
            <h3 className="font-syne font-bold text-xl md:text-2xl uppercase tracking-tight text-dheet-black mb-4">
              {block.heading}
            </h3>
            <p className="text-ash-grey leading-relaxed">{block.content}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

// ============= SECTION RENDERER =============
const SectionRenderer = ({ section, products, collections }) => {
  const typeMap = {
    hero: 'hero_carousel',
    bestsellers: 'products',
    trending: 'products',
    new_arrivals: 'products',
    promo_banner: 'banner',
    lifestyle_banner: 'banner',
    testimonials: 'testimonials',
    about_brand: 'text',
    seo_content: 'seo',
    collections: 'products',
    announcement: 'announcement',
    features: 'features'
  };
  
  const type = typeMap[section.id] || section.id;

  switch (type) {
    case 'hero_carousel':
      return <HeroCarousel content={section.content} />;
    case 'announcement':
      return <AnnouncementStrip content={section.content} />;
    case 'products':
      return <ProductsSection content={section.content} products={products} />;
    case 'banner':
      return <BannerSection content={section.content} />;
    case 'testimonials':
      return <TestimonialsSection content={section.content} />;
    case 'text':
      return <TextSection content={section.content} />;
    case 'seo':
      return <SEOSection content={section.content} />;
    case 'features':
      return <FeaturesSection content={section.content} />;
    default:
      return null;
  }
};

// ============= MAIN HOME COMPONENT =============
const DheetHomeV2 = () => {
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

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-dheet-black"></div>
      </div>
    );
  }

  // Default content
  if (!config?.sections?.length) {
    return (
      <>
        <HomeSEO />
        <div className="min-h-screen bg-bone-white" data-testid="dheet-home-v2">
          <HeroCarousel content={{
            slides: [{
              headline: 'Fresh Tees. Everyday Style.',
              subheadline: 'Trendy t-shirts designed for daily wear, premium comfort, and effortless style.',
              ctaText: 'Shop Now',
              ctaLink: '/shop',
              overlayOpacity: 40
            }],
            autoplay: true,
            showDots: true,
            showArrows: true
          }} />
          <ProductsSection 
            content={{ headline: 'Bestsellers', subheadline: 'Most loved', productSource: 'bestseller', productLimit: 8, showViewAll: true }}
            products={products}
          />
          <SEOSection content={{
            blocks: [
              { heading: 'The Dheet Club', content: 'Premium fast fashion t-shirts for everyday style.' }
            ]
          }} />
        </div>
      </>
    );
  }

  return (
    <>
      <HomeSEO />
      <div className="min-h-screen bg-bone-white" data-testid="dheet-home-v2">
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

export default DheetHomeV2;
