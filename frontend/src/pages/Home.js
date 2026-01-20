import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HomeSEO } from '../components/SEO';
import LazyImage from '../components/LazyImage';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Dynamic Section Renderer
const SectionRenderer = ({ section, products }) => {
  const settings = section.settings || {};
  const content = section.content || {};
  const button = section.button || {};

  // Get responsive value based on screen size
  const getResponsiveValue = (key, defaultVal) => {
    if (typeof window === 'undefined') return content[`${key}_desktop`] || defaultVal;
    const width = window.innerWidth;
    if (width < 768) return content[`${key}_mobile`] || defaultVal;
    if (width < 1024) return content[`${key}_tablet`] || defaultVal;
    return content[`${key}_desktop`] || defaultVal;
  };

  const getResponsivePadding = () => {
    if (typeof window === 'undefined') return settings.padding_desktop || '80px 32px';
    const width = window.innerWidth;
    if (width < 768) return settings.padding_mobile || '40px 16px';
    if (width < 1024) return settings.padding_tablet || '60px 24px';
    return settings.padding_desktop || '80px 32px';
  };

  const getBackground = () => {
    if (settings.background_type === 'gradient') {
      return `linear-gradient(${settings.gradient_direction || 'to bottom'}, ${settings.gradient_start || '#0E0E0E'}, ${settings.gradient_end || '#1a1a1a'})`;
    }
    return settings.background_color || '#EDE9E2';
  };

  const getBackgroundImage = () => {
    if (settings.background_type === 'image' && settings.image_url) {
      const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const imageUrl = width < 768 && settings.mobile_image_url ? settings.mobile_image_url : settings.image_url;
      return imageUrl;
    }
    return null;
  };

  const renderButton = () => {
    if (!button.enabled || !button.text) return null;
    
    // Check device visibility
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    if (width < 768 && button.show_mobile === false) return null;
    if (width >= 768 && width < 1024 && button.show_tablet === false) return null;
    if (width >= 1024 && button.show_desktop === false) return null;

    const isExternal = button.link?.startsWith('http');
    const ButtonComponent = isExternal ? 'a' : Link;
    const linkProps = isExternal ? { href: button.link, target: '_blank', rel: 'noopener noreferrer' } : { to: button.link };

    return (
      <ButtonComponent
        {...linkProps}
        className="inline-block uppercase tracking-widest transition-all duration-300 transform active:scale-95 hover:opacity-90"
        style={{
          backgroundColor: button.style === 'outline' || button.style === 'text' ? 'transparent' : button.bg_color,
          color: button.text_color,
          border: button.style === 'text' ? 'none' : `2px solid ${button.border_color}`,
          padding: `${button.padding_y || 20}px ${button.padding_x || 48}px`,
          borderRadius: `${button.border_radius || 0}px`,
          fontSize: `${button.font_size || 14}px`,
          fontWeight: button.font_weight || '700'
        }}
      >
        {button.text}
      </ButtonComponent>
    );
  };

  // Hero Banner Section
  if (section.type === 'hero_banner') {
    const backgroundImage = getBackgroundImage();
    const height = settings[`height_${typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : typeof window !== 'undefined' && window.innerWidth < 1024 ? 'tablet' : 'desktop'}`] || 80;
    
    return (
      <section 
        className="relative overflow-hidden flex items-center justify-center"
        style={{ minHeight: `${height}vh` }}
        data-testid={`section-${section.id}`}
      >
        {/* Background */}
        {backgroundImage ? (
          <>
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${backgroundImage})` }}
            />
            <div 
              className="absolute inset-0"
              style={{ 
                backgroundColor: settings.overlay_color || '#000',
                opacity: (settings.overlay_opacity || 0) / 100 
              }}
            />
          </>
        ) : (
          <div 
            className="absolute inset-0"
            style={{ background: getBackground() }}
          />
        )}

        {/* Content */}
        <div 
          className="relative z-10 w-full max-w-5xl mx-auto"
          style={{ padding: getResponsivePadding() }}
        >
          <div style={{ textAlign: content.heading_alignment || 'center' }}>
            {content.heading && (
              <h1
                className="uppercase"
                style={{
                  fontFamily: content.heading_font_family || 'Syne',
                  fontSize: `clamp(${getResponsiveValue('heading_font_size', 32)}px, 5vw, ${content.heading_font_size_desktop || 72}px)`,
                  fontWeight: content.heading_font_weight || '800',
                  color: content.heading_color || '#EDE9E2',
                  letterSpacing: content.heading_letter_spacing || '-0.02em',
                  lineHeight: content.heading_line_height || '0.95',
                  whiteSpace: 'pre-line'
                }}
              >
                {content.heading}
              </h1>
            )}

            {content.subheading && (
              <p
                className="mt-4 md:mt-6 uppercase"
                style={{
                  fontFamily: content.subheading_font_family || 'Manrope',
                  fontSize: `clamp(${getResponsiveValue('subheading_font_size', 14)}px, 2vw, ${content.subheading_font_size_desktop || 18}px)`,
                  fontWeight: content.subheading_font_weight || '400',
                  color: content.subheading_color || '#7A7A7A',
                  letterSpacing: content.subheading_letter_spacing || '0.2em',
                  whiteSpace: 'pre-line'
                }}
              >
                {content.subheading}
              </p>
            )}

            {content.description && (
              <p 
                className={`mt-6 max-w-3xl mx-auto ${!content.description_show_mobile ? 'hidden sm:block' : ''}`}
                style={{ color: content.subheading_color || '#7A7A7A' }}
              >
                {content.description}
              </p>
            )}

            <div className="mt-8 md:mt-12">
              {renderButton()}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Text Statement Section
  if (section.type === 'text_statement') {
    return (
      <section 
        style={{ background: getBackground(), padding: getResponsivePadding() }}
        data-testid={`section-${section.id}`}
      >
        <div className="max-w-3xl mx-auto" style={{ textAlign: content.heading_alignment || 'center' }}>
          {content.heading && (
            <h2
              style={{
                fontFamily: content.heading_font_family || 'Syne',
                fontSize: `clamp(${getResponsiveValue('heading_font_size', 28)}px, 4vw, ${content.heading_font_size_desktop || 48}px)`,
                fontWeight: content.heading_font_weight || '700',
                color: content.heading_color || '#0E0E0E',
                letterSpacing: content.heading_letter_spacing || '0',
                lineHeight: content.heading_line_height || '1.1',
                whiteSpace: 'pre-line'
              }}
            >
              {content.heading}
            </h2>
          )}

          {content.subheading && (
            <p
              className="mt-4 md:mt-6"
              style={{
                fontFamily: content.subheading_font_family || 'Manrope',
                fontSize: `clamp(${getResponsiveValue('subheading_font_size', 16)}px, 2vw, ${content.subheading_font_size_desktop || 20}px)`,
                fontWeight: content.subheading_font_weight || '300',
                color: content.subheading_color || '#7A7A7A',
                lineHeight: '1.6',
                whiteSpace: 'pre-line'
              }}
            >
              {content.subheading}
            </p>
          )}

          {button.enabled && (
            <div className="mt-8">
              {renderButton()}
            </div>
          )}
        </div>
      </section>
    );
  }

  // Product Grid Section
  if (section.type === 'product_grid') {
    const source = content.product_source || 'featured';
    const limit = content.product_limit || 3;
    const gridProducts = products[source]?.slice(0, limit) || [];
    const columns = content[`columns_${typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : typeof window !== 'undefined' && window.innerWidth < 1024 ? 'tablet' : 'desktop'}`] || 3;

    return (
      <section 
        style={{ background: getBackground(), padding: getResponsivePadding() }}
        data-testid={`section-${section.id}`}
      >
        <div className="max-w-[1400px] mx-auto">
          {/* Header */}
          <div className="mb-8 sm:mb-12 md:mb-16" style={{ textAlign: content.heading_alignment || 'left' }}>
            {content.heading && (
              <h2
                className="uppercase tracking-tight mb-2 sm:mb-4"
                style={{
                  fontFamily: content.heading_font_family || 'Syne',
                  fontSize: `clamp(${getResponsiveValue('heading_font_size', 28)}px, 4vw, ${content.heading_font_size_desktop || 56}px)`,
                  fontWeight: content.heading_font_weight || '700',
                  color: content.heading_color || '#0E0E0E'
                }}
              >
                {content.heading}
              </h2>
            )}
            {content.subheading && (
              <p 
                className="text-xs sm:text-sm uppercase tracking-widest"
                style={{ color: content.subheading_color || '#7A7A7A' }}
              >
                {content.subheading}
              </p>
            )}
          </div>

          {/* Product Grid */}
          <div 
            className="grid gap-4 sm:gap-x-4 gap-y-8 sm:gap-y-12"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {gridProducts.map((product) => (
              <Link 
                to={`/product/${product.id}`} 
                key={product.id} 
                className="group"
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4 sm:mb-6">
                  <LazyImage 
                    src={product.images?.[0]} 
                    alt={product.name}
                    className="w-full h-full"
                    style={{}}
                  />
                  <div className="absolute inset-0 bg-transparent group-hover:bg-black/5 transition-colors duration-300" />
                  {product.limited && (
                    <span className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-dheet-black text-bone-white px-2 sm:px-4 py-1 sm:py-2 text-[10px] sm:text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <h3 className="font-syne font-bold text-base sm:text-lg md:text-xl uppercase tracking-tight" style={{ color: content.heading_color || '#0E0E0E' }}>
                    {product.name}
                  </h3>
                  <p className="text-xs sm:text-sm uppercase tracking-widest" style={{ color: content.subheading_color || '#7A7A7A' }}>
                    {product.collection}
                  </p>
                  {/* Color Swatches */}
                  {product.color_variants && product.color_variants.length > 0 && (
                    <div className="flex items-center gap-1.5 py-1">
                      {product.color_variants.slice(0, 5).map((variant, idx) => (
                        <div
                          key={idx}
                          className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-gray-300 shadow-sm"
                          style={{ backgroundColor: variant.hex || '#000' }}
                          title={variant.name}
                        />
                      ))}
                      {product.color_variants.length > 5 && (
                        <span className="text-xs text-gray-500">+{product.color_variants.length - 5}</span>
                      )}
                    </div>
                  )}
                  <p className="text-base sm:text-lg font-medium" style={{ color: content.heading_color || '#0E0E0E' }}>
                    ₹{product.price}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Button */}
          {button.enabled && (
            <div className="text-center mt-10 sm:mt-12 md:mt-16">
              {renderButton()}
            </div>
          )}
        </div>
      </section>
    );
  }

  // CTA Banner Section
  if (section.type === 'cta_banner' || section.type === 'collection_highlight' || section.type === 'image_banner') {
    const backgroundImage = getBackgroundImage();

    return (
      <section 
        className="relative overflow-hidden"
        style={{ padding: getResponsivePadding() }}
        data-testid={`section-${section.id}`}
      >
        {/* Background */}
        {backgroundImage ? (
          <>
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${backgroundImage})` }}
            />
            <div 
              className="absolute inset-0"
              style={{ 
                backgroundColor: settings.overlay_color || '#000',
                opacity: (settings.overlay_opacity || 0) / 100 
              }}
            />
          </>
        ) : (
          <div 
            className="absolute inset-0"
            style={{ background: getBackground() }}
          />
        )}

        <div className="relative z-10 max-w-[1400px] mx-auto" style={{ textAlign: content.heading_alignment || 'center' }}>
          {content.heading && (
            <h2
              className="uppercase tracking-tighter mb-4 sm:mb-6"
              style={{
                fontFamily: content.heading_font_family || 'Syne',
                fontSize: `clamp(${getResponsiveValue('heading_font_size', 24)}px, 5vw, ${content.heading_font_size_desktop || 40}px)`,
                fontWeight: content.heading_font_weight || '700',
                color: content.heading_color || '#EDE9E2',
                whiteSpace: 'pre-line'
              }}
            >
              {content.heading}
            </h2>
          )}

          {content.subheading && (
            <p
              className="mb-6 md:mb-8"
              style={{
                fontFamily: content.subheading_font_family || 'Manrope',
                fontSize: `clamp(${getResponsiveValue('subheading_font_size', 14)}px, 2vw, ${content.subheading_font_size_desktop || 18}px)`,
                color: content.subheading_color || '#7A7A7A',
                whiteSpace: 'pre-line'
              }}
            >
              {content.subheading}
            </p>
          )}

          {renderButton()}
        </div>
      </section>
    );
  }

  // Fallback for unknown section types
  return null;
};

const Home = () => {
  const [sections, setSections] = useState([]);
  const [products, setProducts] = useState({
    featured: [],
    bestseller: [],
    new: [],
    sale: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [sectionsRes, featuredRes, bestsellerRes] = await Promise.all([
        axios.get(`${API}/homepage`),
        axios.get(`${API}/products?featured=true`),
        axios.get(`${API}/products?bestseller=true`)
      ]);
      
      setSections(sectionsRes.data);
      setProducts({
        featured: featuredRes.data,
        bestseller: bestsellerRes.data,
        new: featuredRes.data, // Fallback
        sale: bestsellerRes.data // Fallback
      });
    } catch (error) {
      console.error('Failed to fetch homepage data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-dheet-black"></div>
      </div>
    );
  }

  return (
    <>
      <HomeSEO />
      <div className="min-h-screen bg-bone-white" data-testid="home-page">
        {sections.filter(s => s.enabled).map((section) => (
          <SectionRenderer 
            key={section.id} 
            section={section} 
            products={products}
          />
        ))}
      </div>
    </>
  );
};

export default Home;
