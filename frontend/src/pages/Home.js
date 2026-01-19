import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HomeSEO } from '../components/SEO';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [heroContent, setHeroContent] = useState(null);
  const [banners, setBanners] = useState([]);
  const [saleInfo, setSaleInfo] = useState(null);
  const [currentBanner, setCurrentBanner] = useState(0);

  useEffect(() => {
    fetchProducts();
    fetchCMSContent();
  }, []);

  // Auto-rotate banners
  useEffect(() => {
    if (banners.length > 1) {
      const interval = setInterval(() => {
        setCurrentBanner((prev) => (prev + 1) % banners.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [banners.length]);

  const fetchProducts = async () => {
    try {
      const [featuredRes, bestsellerRes] = await Promise.all([
        axios.get(`${API}/products?featured=true`),
        axios.get(`${API}/products?bestseller=true`)
      ]);
      setFeaturedProducts(featuredRes.data.slice(0, 3));
      setBestsellers(bestsellerRes.data.slice(0, 3));
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const fetchCMSContent = async () => {
    try {
      const [heroRes, bannersRes, saleRes] = await Promise.all([
        axios.get(`${API}/hero-content`),
        axios.get(`${API}/banners`),
        axios.get(`${API}/sale-info`)
      ]);
      setHeroContent(heroRes.data);
      setBanners(bannersRes.data);
      setSaleInfo(saleRes.data);
    } catch (error) {
      console.error('Failed to fetch CMS content:', error);
    }
  };

  const nextBanner = () => setCurrentBanner((prev) => (prev + 1) % banners.length);
  const prevBanner = () => setCurrentBanner((prev) => (prev - 1 + banners.length) % banners.length);

  return (
    <>
      <HomeSEO />
      <div className="min-h-screen bg-bone-white" data-testid="home-page">
        {/* Sale Banner - If Active */}
        {saleInfo?.sale_active && (
          <div className="bg-dheet-black text-bone-white text-center py-2 px-4 text-xs sm:text-sm uppercase tracking-widest font-bold" data-testid="sale-banner">
            {saleInfo.sale_title} - {saleInfo.default_discount_type === 'percentage' ? `${saleInfo.default_discount_value}% OFF` : `₹${saleInfo.default_discount_value} OFF`}
          </div>
        )}

        {/* Hero Banners Carousel - If Banners Exist */}
        {banners.length > 0 ? (
          <section className="relative min-h-[60vh] md:min-h-[80vh] overflow-hidden" data-testid="banner-carousel">
            {banners.map((banner, idx) => (
              <div
                key={banner.id}
                className={`absolute inset-0 transition-opacity duration-700 ${idx === currentBanner ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
              >
                <div className="absolute inset-0 bg-dheet-black">
                  <img 
                    src={banner.image_url} 
                    alt={banner.title}
                    className="w-full h-full object-cover opacity-80"
                  />
                </div>
                <div className="relative z-10 flex flex-col items-center justify-center h-full text-center text-bone-white px-4 pt-16">
                  <h2 className="font-syne font-extrabold text-3xl sm:text-4xl md:text-6xl lg:text-7xl uppercase tracking-tighter mb-4">
                    {banner.title}
                  </h2>
                  {banner.subtitle && (
                    <p className="text-sm sm:text-base md:text-lg text-ash-grey uppercase tracking-widest mb-8">
                      {banner.subtitle}
                    </p>
                  )}
                  {banner.cta_text && banner.cta_link && (
                    <Link
                      to={banner.cta_link}
                      className="bg-bone-white text-dheet-black px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all"
                    >
                      {banner.cta_text}
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {/* Banner Navigation */}
            {banners.length > 1 && (
              <>
                <button onClick={prevBanner} className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-bone-white/20 hover:bg-bone-white/40 p-2 transition-colors" aria-label="Previous banner">
                  <ChevronLeft className="w-6 h-6 text-bone-white" />
                </button>
                <button onClick={nextBanner} className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-bone-white/20 hover:bg-bone-white/40 p-2 transition-colors" aria-label="Next banner">
                  <ChevronRight className="w-6 h-6 text-bone-white" />
                </button>
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                  {banners.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentBanner(idx)}
                      className={`w-2 h-2 rounded-full transition-colors ${idx === currentBanner ? 'bg-bone-white' : 'bg-bone-white/40'}`}
                      aria-label={`Go to banner ${idx + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        ) : (
          /* Default Hero Section - If No Banners */
          <section className="min-h-screen flex items-center justify-center px-4 sm:px-6 md:px-8 relative overflow-hidden bg-dheet-black text-bone-white" data-testid="hero-section">
            <div className="absolute inset-0 opacity-5" style={{
              backgroundImage: `url(https://images.pexels.com/photos/3451274/pexels-photo-3451274.jpeg)`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }} />
            
            <div className="relative z-10 text-center max-w-5xl mx-auto w-full pt-16 md:pt-20">
              <h1 className="font-syne font-extrabold text-3xl sm:text-4xl md:text-6xl lg:text-8xl uppercase tracking-tighter leading-[0.9] mb-4 sm:mb-6" data-testid="hero-title">
                {heroContent?.h1_text?.split(' ').slice(0, 1).join(' ') || 'Premium'}<br/>{heroContent?.h1_text?.split(' ').slice(1).join(' ') || 'T-Shirts for Men'}
              </h1>
              
              <p className="text-sm sm:text-base md:text-lg lg:text-2xl text-ash-grey uppercase tracking-[0.15em] sm:tracking-[0.2em] md:tracking-[0.3em] mb-6 sm:mb-8 md:mb-12 font-medium" data-testid="hero-subtitle">
                {heroContent?.h2_text || 'Silent Power'}
              </p>

              {/* SEO Content */}
              {(heroContent?.seo_paragraph || heroContent?.show_on_desktop !== false) && (
                <div className={`max-w-3xl mx-auto mb-6 sm:mb-8 md:mb-12 text-ash-grey text-xs sm:text-sm md:text-base leading-relaxed px-4 ${!heroContent?.show_on_mobile ? 'hidden sm:block' : ''}`}>
                  <p className="mb-3 sm:mb-4 text-bone-white font-medium">
                    {heroContent?.h2_text || 'Silent by design. Dheet by nature.'}
                  </p>
                  {heroContent?.seo_paragraph && (
                    <p className="hidden sm:block">
                      {heroContent.seo_paragraph}
                    </p>
                  )}
                  {!heroContent?.seo_paragraph && (
                    <p className="hidden sm:block">
                      The Dheet Club is a men's streetwear brand focused on <Link to="/shop?collection=oversized" className="text-sand-beige hover:text-bone-white transition-colors">oversized t-shirts</Link>, <Link to="/shop?collection=regular" className="text-sand-beige hover:text-bone-white transition-colors">regular fit essentials</Link>, and <Link to="/shop?collection=typography" className="text-sand-beige hover:text-bone-white transition-colors">statement typography t-shirts</Link>. Made with premium cotton and clean silhouettes, our pieces are designed for those who stay unbothered, move their own way, and wear confidence quietly.
                    </p>
                  )}
                </div>
              )}
              
              <Link 
                to="/shop" 
                className="inline-block w-full sm:w-auto bg-bone-white text-dheet-black px-6 sm:px-8 md:px-12 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95"
                data-testid="hero-cta-button"
              >
                Explore Collection
              </Link>
            </div>
          </section>
        )}

      {/* Featured Collection */}
      <section className="py-16 sm:py-20 md:py-24 lg:py-32 px-4 md:px-8 bg-bone-white" data-testid="featured-section">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-8 sm:mb-12 md:mb-16">
            <h2 className="font-syne font-bold text-2xl sm:text-3xl md:text-4xl lg:text-6xl uppercase tracking-tight mb-2 sm:mb-4 text-dheet-black">Featured</h2>
            <p className="text-ash-grey text-xs sm:text-sm uppercase tracking-widest">First Strike Collection</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-x-4 gap-y-8 sm:gap-y-12">
            {featuredProducts.map((product) => (
              <Link 
                to={`/product/${product.id}`} 
                key={product.id} 
                className="group"
                data-testid={`featured-product-${product.id}`}
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4 sm:mb-6">
                  <img 
                    src={product.images[0]} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:opacity-90 transition-opacity duration-500"
                  />
                  {product.limited && (
                    <span className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-dheet-black text-bone-white px-2 sm:px-4 py-1 sm:py-2 text-[10px] sm:text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <h3 className="font-syne font-bold text-base sm:text-lg md:text-xl uppercase tracking-tight text-dheet-black">{product.name}</h3>
                  <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">{product.collection}</p>
                  <p className="text-base sm:text-lg font-medium text-dheet-black">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-10 sm:mt-12 md:mt-16">
            <Link 
              to="/shop" 
              className="inline-block w-full sm:w-auto border border-dheet-black text-dheet-black px-8 sm:px-12 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300 transform active:scale-95"
              data-testid="view-all-button"
            >
              View All
            </Link>
          </div>
        </div>
      </section>

      {/* Brand Philosophy */}
      <section className="py-16 sm:py-20 md:py-24 lg:py-32 px-4 md:px-8 bg-sand-beige/30" data-testid="philosophy-section">
        <div className="max-w-3xl mx-auto text-center space-y-4 sm:space-y-6 md:space-y-8">
          <h2 className="font-syne font-bold text-2xl sm:text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight text-dheet-black">
            No Validation<br/>Required
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-ash-grey font-light leading-relaxed">
            Built for those who move in silence.<br/>
            Stand your ground. Built different.
          </p>
        </div>
      </section>

      {/* Bestsellers */}
      <section className="py-16 sm:py-20 md:py-24 lg:py-32 px-4 md:px-8 bg-bone-white" data-testid="bestsellers-section">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-8 sm:mb-12 md:mb-16">
            <h2 className="font-syne font-bold text-2xl sm:text-3xl md:text-4xl lg:text-6xl uppercase tracking-tight mb-2 sm:mb-4 text-dheet-black">Bestsellers</h2>
            <p className="text-ash-grey text-xs sm:text-sm uppercase tracking-widest">Most Wanted</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-x-4 gap-y-8 sm:gap-y-12">
            {bestsellers.map((product) => (
              <Link 
                to={`/product/${product.id}`} 
                key={product.id} 
                className="group"
                data-testid={`bestseller-product-${product.id}`}
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4 sm:mb-6">
                  <img 
                    src={product.images[0]} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:opacity-90 transition-opacity duration-500"
                  />
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <h3 className="font-syne font-bold text-base sm:text-lg md:text-xl uppercase tracking-tight text-dheet-black">{product.name}</h3>
                  <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">{product.collection}</p>
                  <p className="text-base sm:text-lg font-medium text-dheet-black">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Drop Banner */}
      <section className="py-16 sm:py-20 md:py-24 lg:py-32 px-4 md:px-8 bg-dheet-black text-bone-white" data-testid="drop-banner">
        <div className="max-w-[1400px] mx-auto text-center">
          <h2 className="font-syne font-extrabold text-3xl sm:text-4xl md:text-5xl lg:text-7xl uppercase tracking-tighter mb-4 sm:mb-6">
            FIRST STRIKE
          </h2>
          <Link 
            to="/shop?limited=true" 
            className="inline-block w-full sm:w-auto bg-bone-white text-dheet-black px-8 sm:px-12 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95"
            data-testid="drop-cta-button"
          >
            Shop Limited
          </Link>
        </div>
      </section>
      </div>
    </>
  );
};

export default Home;
