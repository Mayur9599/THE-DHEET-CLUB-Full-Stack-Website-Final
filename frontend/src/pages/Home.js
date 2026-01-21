import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { HomeSEO } from '../components/SEO';
import LazyImage from '../components/LazyImage';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= Utility Functions =============
const getDeviceType = () => {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
};

// ============= Dynamic Section Renderer =============
const DynamicSection = ({ section, products }) => {
  const [device, setDevice] = useState(getDeviceType());
  
  useEffect(() => {
    const handleResize = () => setDevice(getDeviceType());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  if (!section || !section.is_active) return null;
  
  // Get device-specific values
  const getDeviceValue = (obj, key) => {
    if (!obj) return null;
    return obj[device]?.[key] ?? obj.desktop?.[key] ?? obj[key];
  };
  
  const getSpacing = (type, side) => {
    const spacing = section.spacing?.[device] || section.spacing?.desktop || {};
    return spacing[`${type}${side}`] || 0;
  };
  
  // Build container styles
  const containerStyle = {
    position: 'relative',
    overflow: 'hidden',
    height: section.container?.[device]?.height || section.container?.desktop?.height || 'auto',
    minHeight: section.container?.[device]?.minHeight || section.container?.desktop?.minHeight || 'auto',
    maxHeight: section.container?.[device]?.maxHeight || section.container?.desktop?.maxHeight || 'none',
    backgroundColor: section.container?.backgroundColor || '#0E0E0E',
    paddingTop: `${getSpacing('padding', 'Top')}px`,
    paddingRight: `${getSpacing('padding', 'Right')}px`,
    paddingBottom: `${getSpacing('padding', 'Bottom')}px`,
    paddingLeft: `${getSpacing('padding', 'Left')}px`,
    marginTop: `${getSpacing('margin', 'Top')}px`,
    marginRight: `${getSpacing('margin', 'Right')}px`,
    marginBottom: `${getSpacing('margin', 'Bottom')}px`,
    marginLeft: `${getSpacing('margin', 'Left')}px`,
  };
  
  // Media (image/video) rendering
  const renderMedia = () => {
    const mediaUrl = section.media?.[device]?.url || section.media?.desktop?.url;
    if (!mediaUrl) return null;
    
    const mediaStyle = {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: section.media?.[device]?.objectFit || section.media?.desktop?.objectFit || 'cover',
      objectPosition: `${section.media?.[device]?.positionX ?? 50}% ${section.media?.[device]?.positionY ?? 50}%`,
    };
    
    if (section.media?.type === 'video') {
      return (
        <video
          src={mediaUrl}
          style={mediaStyle}
          autoPlay={section.media?.videoSettings?.autoplay ?? true}
          muted={section.media?.videoSettings?.muted ?? true}
          loop={section.media?.videoSettings?.loop ?? true}
          controls={section.media?.videoSettings?.controls ?? false}
          playsInline
        />
      );
    }
    
    return <img src={mediaUrl} alt="" style={mediaStyle} loading="lazy" />;
  };
  
  // Overlay rendering
  const renderOverlay = () => {
    if (!section.overlay?.enabled) return null;
    
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: section.overlay?.color || '#000000',
          opacity: (section.overlay?.opacity || 40) / 100,
          zIndex: section.overlay?.zIndex || 1,
        }}
      />
    );
  };
  
  // Text content rendering
  const renderText = () => {
    const heading = section.text?.heading;
    const subheading = section.text?.subheading;
    
    if (!heading?.content && !subheading?.content) return null;
    
    const headingSettings = heading?.[device] || heading?.desktop || {};
    const subheadingSettings = subheading?.[device] || subheading?.desktop || {};
    
    return (
      <>
        {heading?.content && (
          <div
            style={{
              position: 'absolute',
              left: `${headingSettings.posX || 50}%`,
              top: `${headingSettings.posY || 40}%`,
              transform: 'translate(-50%, -50%)',
              fontSize: headingSettings.fontSize || '56px',
              fontWeight: headingSettings.fontWeight || '700',
              color: headingSettings.color || '#ffffff',
              textAlign: headingSettings.alignH || 'center',
              zIndex: heading.zIndex || 2,
              whiteSpace: 'pre-line',
              fontFamily: 'Syne, sans-serif',
              textTransform: 'uppercase',
              letterSpacing: '-0.02em',
            }}
          >
            {heading.content}
          </div>
        )}
        
        {subheading?.content && (
          <div
            style={{
              position: 'absolute',
              left: `${subheadingSettings.posX || 50}%`,
              top: `${subheadingSettings.posY || 52}%`,
              transform: 'translate(-50%, -50%)',
              fontSize: subheadingSettings.fontSize || '20px',
              fontWeight: subheadingSettings.fontWeight || '400',
              color: subheadingSettings.color || '#cccccc',
              textAlign: subheadingSettings.alignH || 'center',
              zIndex: subheading.zIndex || 2,
              whiteSpace: 'pre-line',
              fontFamily: 'Manrope, sans-serif',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            {subheading.content}
          </div>
        )}
      </>
    );
  };
  
  // CTA Button rendering
  const renderCTA = () => {
    if (!section.cta?.enabled) return null;
    
    const ctaSettings = section.cta?.[device] || section.cta?.desktop || {};
    const style = section.cta?.style || {};
    
    const getCTALink = () => {
      const linkType = section.cta?.linkType;
      const link = section.cta?.link;
      
      if (linkType === 'external' && link) return link;
      if (linkType === 'collection' && link) return `/shop?collection=${link}`;
      if (linkType === 'product' && link) return `/product/${link}`;
      return link || '/shop';
    };
    
    const isExternal = section.cta?.linkType === 'external';
    const ButtonComponent = isExternal ? 'a' : Link;
    const linkProps = isExternal 
      ? { href: getCTALink(), target: '_blank', rel: 'noopener noreferrer' }
      : { to: getCTALink() };
    
    return (
      <ButtonComponent
        {...linkProps}
        style={{
          position: 'absolute',
          left: `${ctaSettings.posX || 50}%`,
          top: `${ctaSettings.posY || 68}%`,
          transform: 'translate(-50%, -50%)',
          backgroundColor: style.backgroundColor || '#ffffff',
          color: style.textColor || '#000000',
          padding: `${ctaSettings.paddingY || 16}px ${ctaSettings.paddingX || 32}px`,
          fontSize: ctaSettings.fontSize || '14px',
          fontWeight: '700',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          border: 'none',
          borderRadius: `${style.borderRadius || 0}px`,
          cursor: 'pointer',
          textDecoration: 'none',
          zIndex: section.cta?.zIndex || 3,
          transition: 'all 0.3s ease',
          fontFamily: 'Manrope, sans-serif',
        }}
        className="hover:opacity-90 active:scale-95"
      >
        {section.cta?.text || 'Shop Now'}
      </ButtonComponent>
    );
  };
  
  // ============= Section Type Renderers =============
  
  // Hero Banner / Banner / Video Banner / CTA Banner
  if (['hero_banner', 'banner', 'video_banner', 'cta_banner'].includes(section.type)) {
    return (
      <section style={containerStyle} data-testid={`section-${section.id}`}>
        {renderMedia()}
        {renderOverlay()}
        {renderText()}
        {renderCTA()}
      </section>
    );
  }
  
  // Collection Grid
  if (section.type === 'collection') {
    const collectionId = section.grid?.collectionId;
    const columns = section.grid?.columns?.[device] || section.grid?.columns?.desktop || 4;
    const limit = section.grid?.limit || 8;
    
    // Filtered products by collection
    const collectionProducts = collectionId 
      ? products.filter(p => p.collection === collectionId || p.collections?.includes(collectionId)).slice(0, limit)
      : products.slice(0, limit);
    
    return (
      <section style={{ ...containerStyle, display: 'block' }} data-testid={`section-${section.id}`}>
        <div className="max-w-[1400px] mx-auto px-4">
          {section.text?.heading?.content && (
            <h2 
              className="font-syne font-bold uppercase tracking-tight mb-8"
              style={{
                fontSize: section.text?.heading?.[device]?.fontSize || '48px',
                color: section.text?.heading?.[device]?.color || '#0E0E0E',
              }}
            >
              {section.text.heading.content}
            </h2>
          )}
          
          <div 
            className="grid gap-4 sm:gap-6"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {collectionProducts.map((product) => (
              <Link to={`/product/${product.id}`} key={product.id} className="group">
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4">
                  <LazyImage 
                    src={product.images?.[0]} 
                    alt={product.name}
                    className="w-full h-full"
                  />
                  <div className="absolute inset-0 bg-transparent group-hover:bg-black/5 transition-colors duration-300" />
                  {product.limited && (
                    <span className="absolute top-2 left-2 bg-dheet-black text-bone-white px-2 py-1 text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  <h3 className="font-syne font-bold text-base md:text-lg uppercase tracking-tight">{product.name}</h3>
                  <p className="text-xs uppercase tracking-widest text-ash-grey">{product.collection}</p>
                  {product.color_variants?.length > 0 && (
                    <div className="flex gap-1">
                      {product.color_variants.slice(0, 5).map((v, i) => (
                        <div key={i} className="w-4 h-4 rounded-full border border-gray-300" style={{ backgroundColor: v.hex }} title={v.name} />
                      ))}
                      {product.color_variants.length > 5 && <span className="text-xs text-gray-500">+{product.color_variants.length - 5}</span>}
                    </div>
                  )}
                  <p className="text-lg font-medium">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>
          
          {section.cta?.enabled && (
            <div className="text-center mt-12">
              {renderCTA()}
            </div>
          )}
        </div>
      </section>
    );
  }
  
  // Product Grid
  if (section.type === 'product_grid') {
    const columns = section.grid?.columns?.[device] || section.grid?.columns?.desktop || 3;
    const limit = section.grid?.limit || 6;
    const gridType = section.grid?.type || 'featured';
    
    // Get products based on type
    let gridProducts = [];
    if (gridType === 'featured') {
      gridProducts = products.filter(p => p.featured).slice(0, limit);
    } else if (gridType === 'bestseller') {
      gridProducts = products.filter(p => p.bestseller).slice(0, limit);
    } else if (gridType === 'new_arrival') {
      gridProducts = products.filter(p => p.new_arrival).slice(0, limit);
    } else if (section.grid?.productIds?.length > 0) {
      gridProducts = products.filter(p => section.grid.productIds.includes(p.id)).slice(0, limit);
    } else {
      gridProducts = products.slice(0, limit);
    }
    
    return (
      <section style={{ ...containerStyle, display: 'block' }} data-testid={`section-${section.id}`}>
        <div className="max-w-[1400px] mx-auto px-4">
          {section.text?.heading?.content && (
            <h2 
              className="font-syne font-bold uppercase tracking-tight mb-8"
              style={{
                fontSize: section.text?.heading?.[device]?.fontSize || '48px',
                color: section.text?.heading?.[device]?.color || '#0E0E0E',
              }}
            >
              {section.text.heading.content}
            </h2>
          )}
          {section.text?.subheading?.content && (
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-8">
              {section.text.subheading.content}
            </p>
          )}
          
          <div 
            className="grid gap-4 sm:gap-6 gap-y-8"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {gridProducts.map((product) => (
              <Link to={`/product/${product.id}`} key={product.id} className="group">
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4">
                  <LazyImage 
                    src={product.images?.[0]} 
                    alt={product.name}
                    className="w-full h-full"
                  />
                  <div className="absolute inset-0 bg-transparent group-hover:bg-black/5 transition-colors duration-300" />
                  {product.limited && (
                    <span className="absolute top-2 left-2 bg-dheet-black text-bone-white px-2 py-1 text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                  {product.bestseller && (
                    <span className="absolute top-2 right-2 bg-yellow-500 text-dheet-black px-2 py-1 text-xs uppercase tracking-widest font-bold">
                      Bestseller
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  <h3 className="font-syne font-bold text-base md:text-lg uppercase tracking-tight">{product.name}</h3>
                  <p className="text-xs uppercase tracking-widest text-ash-grey">{product.collection}</p>
                  {product.color_variants?.length > 0 && (
                    <div className="flex gap-1">
                      {product.color_variants.slice(0, 5).map((v, i) => (
                        <div key={i} className="w-4 h-4 rounded-full border border-gray-300" style={{ backgroundColor: v.hex }} title={v.name} />
                      ))}
                      {product.color_variants.length > 5 && <span className="text-xs text-gray-500">+{product.color_variants.length - 5}</span>}
                    </div>
                  )}
                  <p className="text-lg font-medium">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>
          
          {section.cta?.enabled && (
            <div className="text-center mt-12">
              <Link
                to={section.cta?.link || '/shop'}
                className="inline-block uppercase tracking-widest font-bold transition-all duration-300 hover:opacity-90"
                style={{
                  backgroundColor: section.cta?.style?.backgroundColor || '#0E0E0E',
                  color: section.cta?.style?.textColor || '#EDE9E2',
                  padding: `${section.cta?.[device]?.paddingY || 16}px ${section.cta?.[device]?.paddingX || 32}px`,
                  fontSize: section.cta?.[device]?.fontSize || '14px',
                }}
              >
                {section.cta?.text || 'View All'}
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }
  
  // Text Section
  if (section.type === 'text_section') {
    return (
      <section style={{ ...containerStyle, display: 'block' }} data-testid={`section-${section.id}`}>
        <div className="max-w-3xl mx-auto text-center px-4">
          {section.text?.heading?.content && (
            <h2 
              className="font-syne font-bold uppercase tracking-tight mb-6"
              style={{
                fontSize: section.text?.heading?.[device]?.fontSize || '48px',
                color: section.text?.heading?.[device]?.color || '#0E0E0E',
              }}
            >
              {section.text.heading.content}
            </h2>
          )}
          {section.text?.subheading?.content && (
            <p 
              className="leading-relaxed"
              style={{
                fontSize: section.text?.subheading?.[device]?.fontSize || '18px',
                color: section.text?.subheading?.[device]?.color || '#666666',
              }}
            >
              {section.text.subheading.content}
            </p>
          )}
          {section.richText?.content && (
            <div 
              className="prose prose-lg mx-auto mt-6"
              style={{
                fontSize: section.richText?.[device]?.fontSize || '16px',
                lineHeight: section.richText?.[device]?.lineHeight || '1.6',
              }}
              dangerouslySetInnerHTML={{ __html: section.richText.content }}
            />
          )}
          {section.cta?.enabled && (
            <div className="mt-8">
              <Link
                to={section.cta?.link || '/shop'}
                className="inline-block uppercase tracking-widest font-bold transition-all duration-300 hover:opacity-90"
                style={{
                  backgroundColor: section.cta?.style?.backgroundColor || '#0E0E0E',
                  color: section.cta?.style?.textColor || '#EDE9E2',
                  padding: `${section.cta?.[device]?.paddingY || 16}px ${section.cta?.[device]?.paddingX || 32}px`,
                }}
              >
                {section.cta?.text || 'Learn More'}
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }
  
  // Fallback - unknown section type
  return null;
};

// ============= Legacy Section Renderer (for old format compatibility) =============
const LegacySectionRenderer = ({ section, products }) => {
  const settings = section.settings || {};
  const content = section.content || {};
  const button = section.button || {};
  
  const getBackground = () => {
    if (settings.background_type === 'gradient') {
      return `linear-gradient(${settings.gradient_direction || 'to bottom'}, ${settings.gradient_start || '#0E0E0E'}, ${settings.gradient_end || '#1a1a1a'})`;
    }
    return settings.background_color || '#EDE9E2';
  };

  const getResponsivePadding = () => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    if (width < 768) return settings.padding_mobile || '40px 16px';
    if (width < 1024) return settings.padding_tablet || '60px 24px';
    return settings.padding_desktop || '80px 32px';
  };
  
  const getBackgroundImage = () => {
    if (settings.background_type === 'image' && settings.image_url) {
      const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
      return width < 768 && settings.mobile_image_url ? settings.mobile_image_url : settings.image_url;
    }
    return null;
  };
  
  const renderButton = () => {
    if (!button.enabled || !button.text) return null;
    const isExternal = button.link?.startsWith('http');
    const ButtonComponent = isExternal ? 'a' : Link;
    const linkProps = isExternal ? { href: button.link, target: '_blank', rel: 'noopener noreferrer' } : { to: button.link };

    return (
      <ButtonComponent
        {...linkProps}
        className="inline-block uppercase tracking-widest transition-all duration-300 hover:opacity-90"
        style={{
          backgroundColor: button.style === 'outline' ? 'transparent' : button.bg_color,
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
  
  // Hero Banner
  if (section.type === 'hero_banner') {
    const backgroundImage = getBackgroundImage();
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const height = width < 768 ? settings.height_mobile : width < 1024 ? settings.height_tablet : settings.height_desktop;
    
    return (
      <section 
        className="relative overflow-hidden flex items-center justify-center"
        style={{ minHeight: `${height || 80}vh` }}
        data-testid={`section-${section.id}`}
      >
        {backgroundImage ? (
          <>
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${backgroundImage})` }} />
            <div className="absolute inset-0" style={{ backgroundColor: settings.overlay_color || '#000', opacity: (settings.overlay_opacity || 0) / 100 }} />
          </>
        ) : (
          <div className="absolute inset-0" style={{ background: getBackground() }} />
        )}
        <div className="relative z-10 w-full max-w-5xl mx-auto" style={{ padding: getResponsivePadding() }}>
          <div style={{ textAlign: content.heading_alignment || 'center' }}>
            {content.heading && (
              <h1 className="uppercase" style={{
                fontFamily: content.heading_font_family || 'Syne',
                fontSize: `clamp(32px, 5vw, ${content.heading_font_size_desktop || 72}px)`,
                fontWeight: content.heading_font_weight || '800',
                color: content.heading_color || '#EDE9E2',
                letterSpacing: content.heading_letter_spacing || '-0.02em',
                lineHeight: content.heading_line_height || '0.95',
              }}>
                {content.heading}
              </h1>
            )}
            {content.subheading && (
              <p className="mt-4 md:mt-6 uppercase" style={{
                fontFamily: content.subheading_font_family || 'Manrope',
                fontSize: `clamp(14px, 2vw, ${content.subheading_font_size_desktop || 18}px)`,
                color: content.subheading_color || '#7A7A7A',
                letterSpacing: content.subheading_letter_spacing || '0.2em',
              }}>
                {content.subheading}
              </p>
            )}
            <div className="mt-8 md:mt-12">{renderButton()}</div>
          </div>
        </div>
      </section>
    );
  }
  
  // Product Grid (Legacy)
  if (section.type === 'product_grid') {
    const source = content.product_source || 'featured';
    const limit = content.product_limit || 3;
    const gridProducts = source === 'featured' 
      ? products.filter(p => p.featured).slice(0, limit)
      : source === 'bestseller' 
        ? products.filter(p => p.bestseller).slice(0, limit)
        : products.slice(0, limit);
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const columns = width < 768 ? (content.columns_mobile || 2) : width < 1024 ? (content.columns_tablet || 3) : (content.columns_desktop || 3);

    return (
      <section style={{ background: getBackground(), padding: getResponsivePadding() }} data-testid={`section-${section.id}`}>
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-8 sm:mb-12 md:mb-16" style={{ textAlign: content.heading_alignment || 'left' }}>
            {content.heading && (
              <h2 className="uppercase tracking-tight mb-2 sm:mb-4 font-syne font-bold" style={{ color: content.heading_color || '#0E0E0E' }}>
                {content.heading}
              </h2>
            )}
            {content.subheading && (
              <p className="text-xs sm:text-sm uppercase tracking-widest" style={{ color: content.subheading_color || '#7A7A7A' }}>
                {content.subheading}
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:gap-x-4 gap-y-8 sm:gap-y-12" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {gridProducts.map((product) => (
              <Link to={`/product/${product.id}`} key={product.id} className="group">
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4 sm:mb-6">
                  <LazyImage src={product.images?.[0]} alt={product.name} className="w-full h-full" />
                  {product.limited && (
                    <span className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-dheet-black text-bone-white px-2 sm:px-4 py-1 sm:py-2 text-[10px] sm:text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                </div>
                <div className="space-y-1 sm:space-y-2">
                  <h3 className="font-syne font-bold text-base sm:text-lg md:text-xl uppercase tracking-tight">{product.name}</h3>
                  <p className="text-xs sm:text-sm uppercase tracking-widest text-ash-grey">{product.collection}</p>
                  <p className="text-base sm:text-lg font-medium">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>
          {button.enabled && <div className="text-center mt-10 sm:mt-12 md:mt-16">{renderButton()}</div>}
        </div>
      </section>
    );
  }
  
  // Text Statement
  if (section.type === 'text_statement') {
    return (
      <section style={{ background: getBackground(), padding: getResponsivePadding() }} data-testid={`section-${section.id}`}>
        <div className="max-w-3xl mx-auto" style={{ textAlign: content.heading_alignment || 'center' }}>
          {content.heading && (
            <h2 style={{
              fontFamily: content.heading_font_family || 'Syne',
              fontWeight: content.heading_font_weight || '700',
              color: content.heading_color || '#0E0E0E',
            }}>
              {content.heading}
            </h2>
          )}
          {content.subheading && (
            <p className="mt-4 md:mt-6" style={{ color: content.subheading_color || '#7A7A7A' }}>
              {content.subheading}
            </p>
          )}
          {button.enabled && <div className="mt-8">{renderButton()}</div>}
        </div>
      </section>
    );
  }
  
  // CTA Banner / Image Banner / Collection Highlight
  if (['cta_banner', 'collection_highlight', 'image_banner'].includes(section.type)) {
    const backgroundImage = getBackgroundImage();

    return (
      <section className="relative overflow-hidden" style={{ padding: getResponsivePadding() }} data-testid={`section-${section.id}`}>
        {backgroundImage ? (
          <>
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${backgroundImage})` }} />
            <div className="absolute inset-0" style={{ backgroundColor: settings.overlay_color || '#000', opacity: (settings.overlay_opacity || 0) / 100 }} />
          </>
        ) : (
          <div className="absolute inset-0" style={{ background: getBackground() }} />
        )}
        <div className="relative z-10 max-w-[1400px] mx-auto" style={{ textAlign: content.heading_alignment || 'center' }}>
          {content.heading && (
            <h2 className="uppercase tracking-tighter mb-4 sm:mb-6 font-syne font-bold" style={{ color: content.heading_color || '#EDE9E2' }}>
              {content.heading}
            </h2>
          )}
          {content.subheading && (
            <p className="mb-6 md:mb-8" style={{ color: content.subheading_color || '#7A7A7A' }}>
              {content.subheading}
            </p>
          )}
          {renderButton()}
        </div>
      </section>
    );
  }
  
  return null;
};

// ============= Main Home Component =============
const Home = () => {
  const [sections, setSections] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isNewFormat, setIsNewFormat] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      // Try to fetch from new Homepage Manager first
      const [newSectionsRes, productsRes] = await Promise.all([
        axios.get(`${API}/homepage/sections`).catch(() => ({ data: [] })),
        axios.get(`${API}/products`)
      ]);
      
      // Check if we have new format sections
      if (newSectionsRes.data && newSectionsRes.data.length > 0) {
        setSections(newSectionsRes.data);
        setIsNewFormat(true);
      } else {
        // Fallback to old format
        const oldSectionsRes = await axios.get(`${API}/homepage`);
        setSections(oldSectionsRes.data || []);
        setIsNewFormat(false);
      }
      
      setProducts(productsRes.data || []);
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

  // If no sections, show a placeholder
  if (!sections || sections.length === 0) {
    return (
      <>
        <HomeSEO />
        <div className="min-h-screen bg-bone-white flex items-center justify-center" data-testid="home-page-empty">
          <div className="text-center">
            <h1 className="font-syne font-bold text-4xl uppercase mb-4">THE DHEET CLUB</h1>
            <p className="text-ash-grey">Configure your homepage in Admin → Homepage</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <HomeSEO />
      <div className="min-h-screen bg-bone-white" data-testid="home-page">
        {sections
          .filter(s => isNewFormat ? s.is_active : s.enabled)
          .sort((a, b) => (isNewFormat ? (a.priority || 0) : (a.order || 0)) - (isNewFormat ? (b.priority || 0) : (b.order || 0)))
          .map((section) => (
            isNewFormat ? (
              <DynamicSection 
                key={section.id} 
                section={section} 
                products={products}
              />
            ) : (
              <LegacySectionRenderer 
                key={section.id} 
                section={section} 
                products={products}
              />
            )
          ))}
      </div>
    </>
  );
};

export default Home;
