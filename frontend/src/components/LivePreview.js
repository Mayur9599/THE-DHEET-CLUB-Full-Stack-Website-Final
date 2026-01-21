/**
 * LIVE PREVIEW ENGINE - Pixel-Perfect Real-Time Preview
 * ======================================================
 * Uses ACTUAL frontend components for 100% consistency.
 * No mockups, no approximations - true WYSIWYG.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Tablet, Smartphone, Maximize2, Minimize2, RefreshCw, Move, ExternalLink } from 'lucide-react';
import axios from 'axios';
import LazyImage from '../LazyImage';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Device presets matching actual frontend breakpoints
const DEVICE_PRESETS = {
  desktop: { width: 1920, height: 1080, label: 'Desktop', icon: Monitor },
  tablet: { width: 768, height: 1024, label: 'Tablet', icon: Tablet },
  mobile: { width: 375, height: 812, label: 'Mobile', icon: Smartphone }
};

// ============= EXACT COPY of DynamicSection from Home.js =============
// This ensures pixel-perfect consistency with the live frontend
const DynamicSection = ({ section, products, device = 'desktop', isPreview = false }) => {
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
      if (linkType === 'category' && link) return `/shop?category=${link}`;
      if (linkType === 'campaign' && link) return `/campaign/${link}`;
      return link || '/shop';
    };
    
    const isExternal = section.cta?.linkType === 'external';
    
    // In preview mode, don't navigate - just show the button
    if (isPreview) {
      return (
        <button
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
            zIndex: section.cta?.zIndex || 3,
            transition: 'all 0.3s ease',
            fontFamily: 'Manrope, sans-serif',
          }}
          className="hover:opacity-90 active:scale-95"
        >
          {section.cta?.text || 'Shop Now'}
        </button>
      );
    }
    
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
  
  // Hero Banner / Banner / Video Banner / CTA Banner
  if (['hero_banner', 'banner', 'video_banner', 'cta_banner'].includes(section.type)) {
    return (
      <section style={containerStyle} data-testid={`preview-section-${section.id}`}>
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
    const collectionProducts = collectionId 
      ? products.filter(p => p.collection === collectionId || p.collections?.includes(collectionId)).slice(0, limit)
      : products.slice(0, limit);
    
    return (
      <section style={{ ...containerStyle, display: 'block' }} data-testid={`preview-section-${section.id}`}>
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
              <div key={product.id} className="group">
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4">
                  {product.images?.[0] && (
                    <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                  )}
                  {product.limited && (
                    <span className="absolute top-2 left-2 bg-dheet-black text-bone-white px-2 py-1 text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  <h3 className="font-syne font-bold text-base md:text-lg uppercase tracking-tight">{product.name}</h3>
                  <p className="text-xs uppercase tracking-widest text-ash-grey">{product.collection}</p>
                  <p className="text-lg font-medium">₹{product.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }
  
  // Product Grid
  if (section.type === 'product_grid') {
    const columns = section.grid?.columns?.[device] || section.grid?.columns?.desktop || 3;
    const limit = section.grid?.limit || 6;
    const gridType = section.grid?.type || 'featured';
    
    let gridProducts = [];
    if (gridType === 'featured') {
      gridProducts = products.filter(p => p.featured).slice(0, limit);
    } else if (gridType === 'bestseller') {
      gridProducts = products.filter(p => p.bestseller).slice(0, limit);
    } else if (gridType === 'new_arrival') {
      gridProducts = products.filter(p => p.new_arrival).slice(0, limit);
    } else {
      gridProducts = products.slice(0, limit);
    }
    
    return (
      <section style={{ ...containerStyle, display: 'block' }} data-testid={`preview-section-${section.id}`}>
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
            className="grid gap-4 sm:gap-6 gap-y-8"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {gridProducts.map((product) => (
              <div key={product.id} className="group">
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4">
                  {product.images?.[0] && (
                    <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                  )}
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
                  <p className="text-lg font-medium">₹{product.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }
  
  // Text Section
  if (section.type === 'text_section') {
    return (
      <section style={{ ...containerStyle, display: 'block' }} data-testid={`preview-section-${section.id}`}>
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
        </div>
      </section>
    );
  }
  
  return null;
};

// ============= Live Preview Container =============
const LivePreviewFrame = ({ 
  sections = [], 
  products = [],
  currentDevice = 'desktop',
  selectedSectionId = null,
  onDeviceChange,
  showDeviceControls = true,
  resizable = true,
  className = ''
}) => {
  const [viewportWidth, setViewportWidth] = useState(DEVICE_PRESETS[currentDevice].width);
  const [isResizing, setIsResizing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  useEffect(() => {
    setViewportWidth(DEVICE_PRESETS[currentDevice].width);
  }, [currentDevice]);

  const handleResizeStart = (e) => {
    if (!resizable) return;
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = viewportWidth;
    document.addEventListener('mousemove', handleResizeMove);
    document.addEventListener('mouseup', handleResizeEnd);
  };

  const handleResizeMove = useCallback((e) => {
    const diff = e.clientX - startXRef.current;
    const newWidth = Math.max(320, Math.min(1920, startWidthRef.current + diff * 2)); // *2 for both sides
    setViewportWidth(newWidth);
  }, []);

  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);
    document.removeEventListener('mousemove', handleResizeMove);
    document.removeEventListener('mouseup', handleResizeEnd);
  }, [handleResizeMove]);

  // Determine effective device based on viewport width
  const getEffectiveDevice = () => {
    if (viewportWidth < 768) return 'mobile';
    if (viewportWidth < 1024) return 'tablet';
    return 'desktop';
  };

  const effectiveDevice = getEffectiveDevice();

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Device Controls */}
      {showDeviceControls && (
        <div className="flex items-center justify-between px-4 py-3 bg-[#1a1a1a] border-b border-ash-grey/20">
          <div className="flex items-center gap-2">
            {Object.entries(DEVICE_PRESETS).map(([key, preset]) => {
              const Icon = preset.icon;
              return (
                <button
                  key={key}
                  onClick={() => onDeviceChange?.(key)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs font-bold uppercase transition-all ${
                    currentDevice === key
                      ? 'bg-bone-white text-dheet-black'
                      : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {preset.label}
                </button>
              );
            })}
          </div>
          
          <div className="flex items-center gap-4 text-xs text-ash-grey">
            <span className="font-mono">{Math.round(viewportWidth)} × {DEVICE_PRESETS[currentDevice].height}px</span>
            <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold ${
              effectiveDevice === 'desktop' ? 'bg-blue-500/20 text-blue-400' :
              effectiveDevice === 'tablet' ? 'bg-purple-500/20 text-purple-400' :
              'bg-green-500/20 text-green-400'
            }`}>
              {effectiveDevice}
            </span>
          </div>
        </div>
      )}

      {/* Preview Viewport */}
      <div className="flex-1 overflow-auto bg-[#0a0a0a] p-8 flex justify-center">
        <div 
          ref={containerRef}
          className="relative bg-bone-white shadow-2xl transition-all duration-300"
          style={{ 
            width: viewportWidth,
            maxWidth: '100%',
            minHeight: '600px',
            transformOrigin: 'top center'
          }}
        >
          {/* Resize handles */}
          {resizable && (
            <>
              <div
                onMouseDown={handleResizeStart}
                className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-500/30 transition-colors z-50"
                style={{ marginLeft: '-4px' }}
              />
              <div
                onMouseDown={handleResizeStart}
                className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-500/30 transition-colors z-50"
                style={{ marginRight: '-4px' }}
              />
            </>
          )}

          {/* Content */}
          <div className="min-h-screen bg-bone-white">
            {sections.length === 0 ? (
              <div className="flex items-center justify-center min-h-[400px] text-center text-ash-grey">
                <div>
                  <p className="text-lg font-bold mb-2">No sections yet</p>
                  <p className="text-sm">Add sections to see the preview</p>
                </div>
              </div>
            ) : (
              sections
                .filter(s => s.is_active)
                .sort((a, b) => (a.priority || 0) - (b.priority || 0))
                .map((section) => (
                  <div
                    key={section.id}
                    className={`relative transition-all ${
                      selectedSectionId === section.id 
                        ? 'ring-2 ring-blue-500 ring-inset' 
                        : ''
                    }`}
                  >
                    <DynamicSection 
                      section={section} 
                      products={products}
                      device={effectiveDevice}
                      isPreview={true}
                    />
                    {selectedSectionId === section.id && (
                      <div className="absolute top-2 left-2 bg-blue-500 text-white px-2 py-1 text-xs font-bold uppercase z-50">
                        Editing
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Width indicator during resize */}
      {isResizing && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="bg-dheet-black text-bone-white px-4 py-2 rounded-lg font-mono text-lg">
            {Math.round(viewportWidth)}px
          </div>
        </div>
      )}
    </div>
  );
};

// ============= Single Section Preview =============
const SectionPreview = ({ 
  section, 
  products = [],
  device = 'desktop',
  className = ''
}) => {
  if (!section) return null;
  
  return (
    <div className={`bg-bone-white overflow-hidden ${className}`}>
      <DynamicSection 
        section={section} 
        products={products}
        device={device}
        isPreview={true}
      />
    </div>
  );
};

// ============= Exports =============
export { 
  LivePreviewFrame, 
  SectionPreview, 
  DynamicSection,
  DEVICE_PRESETS 
};
export default LivePreviewFrame;
