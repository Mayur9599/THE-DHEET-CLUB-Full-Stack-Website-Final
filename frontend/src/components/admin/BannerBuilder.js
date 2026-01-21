/**
 * Visual Banner Builder Component
 * Features:
 * - Form-based positioning with live preview
 * - Container controls (height, width, units: px/%/vh/vw)
 * - Text & CTA positioning (X, Y, Z axes)
 * - 9-point anchor selector
 * - Device-wise layouts (Desktop/Tablet/Mobile)
 * - Direct media upload
 * - Smart CTA system
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Image, Video, Type, MousePointer2, Move, Layers, Monitor, Tablet, Smartphone,
  Plus, Trash2, Eye, EyeOff, Copy, Save, RotateCcw, Upload, X, ChevronDown,
  ChevronUp, Link2, ExternalLink, ShoppingBag, FileText, Maximize2, Settings2,
  AlignLeft, AlignCenter, AlignRight, AlignVerticalJustifyStart, AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd, GripVertical, RefreshCw
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Unit options for dimensions
const UNIT_OPTIONS = ['px', '%', 'vh', 'vw', 'auto'];

// 9-point anchor positions
const ANCHOR_POSITIONS = [
  { id: 'top-left', label: 'Top Left', x: 'left', y: 'top' },
  { id: 'top-center', label: 'Top Center', x: 'center', y: 'top' },
  { id: 'top-right', label: 'Top Right', x: 'right', y: 'top' },
  { id: 'middle-left', label: 'Middle Left', x: 'left', y: 'center' },
  { id: 'middle-center', label: 'Center', x: 'center', y: 'center' },
  { id: 'middle-right', label: 'Middle Right', x: 'right', y: 'center' },
  { id: 'bottom-left', label: 'Bottom Left', x: 'left', y: 'bottom' },
  { id: 'bottom-center', label: 'Bottom Center', x: 'center', y: 'bottom' },
  { id: 'bottom-right', label: 'Bottom Right', x: 'right', y: 'bottom' },
];

// CTA Types
const CTA_TYPES = [
  { id: 'none', label: 'No CTA' },
  { id: 'collection', label: 'Collection' },
  { id: 'product', label: 'Product' },
  { id: 'product_bestselling', label: 'Best Selling Product' },
  { id: 'product_latest', label: 'Latest Product' },
  { id: 'custom_page', label: 'Custom Page' },
  { id: 'external', label: 'External Link' },
];

// Default banner template
const getDefaultBanner = () => ({
  id: `banner_${Date.now()}`,
  name: 'New Banner',
  is_active: true,
  priority: 1,
  
  // Container settings
  container: {
    desktop: { height: 500, heightUnit: 'px', width: 100, widthUnit: '%', minHeight: 300, maxHeight: 800 },
    tablet: { height: 400, heightUnit: 'px', width: 100, widthUnit: '%', minHeight: 250, maxHeight: 600 },
    mobile: { height: 300, heightUnit: 'px', width: 100, widthUnit: '%', minHeight: 200, maxHeight: 500 },
    overflow: 'hidden',
    backgroundColor: '#0E0E0E'
  },
  
  // Media settings
  media: {
    type: 'image', // image | video
    desktop: { url: '', objectFit: 'cover', focalPointX: 50, focalPointY: 50 },
    tablet: { url: '', objectFit: 'cover', focalPointX: 50, focalPointY: 50 },
    mobile: { url: '', objectFit: 'cover', focalPointX: 50, focalPointY: 50 },
    video: {
      autoplay: true,
      muted: true,
      loop: true,
      playsinline: true,
      poster: '',
      fallbackImage: ''
    },
    lazyLoad: true
  },
  
  // Text elements
  elements: [
    {
      id: 'heading',
      type: 'heading',
      content: 'BANNER HEADING',
      desktop: {
        visible: true,
        anchor: 'middle-center',
        offsetX: 0, offsetY: -40, offsetXUnit: 'px', offsetYUnit: 'px',
        fontSize: 48, fontWeight: '700', fontFamily: 'Syne',
        color: '#FFFFFF', textAlign: 'center',
        letterSpacing: '0.1em', lineHeight: 1.1,
        textTransform: 'uppercase',
        rotation: 0, zIndex: 10,
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      },
      tablet: {
        visible: true,
        anchor: 'middle-center',
        offsetX: 0, offsetY: -30, offsetXUnit: 'px', offsetYUnit: 'px',
        fontSize: 36, fontWeight: '700', fontFamily: 'Syne',
        color: '#FFFFFF', textAlign: 'center',
        letterSpacing: '0.1em', lineHeight: 1.1,
        textTransform: 'uppercase',
        rotation: 0, zIndex: 10,
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      },
      mobile: {
        visible: true,
        anchor: 'middle-center',
        offsetX: 0, offsetY: -20, offsetXUnit: 'px', offsetYUnit: 'px',
        fontSize: 24, fontWeight: '700', fontFamily: 'Syne',
        color: '#FFFFFF', textAlign: 'center',
        letterSpacing: '0.05em', lineHeight: 1.1,
        textTransform: 'uppercase',
        rotation: 0, zIndex: 10,
        padding: { top: 0, right: 20, bottom: 0, left: 20 },
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      }
    },
    {
      id: 'subheading',
      type: 'subheading',
      content: 'Subheading text goes here',
      desktop: {
        visible: true,
        anchor: 'middle-center',
        offsetX: 0, offsetY: 20, offsetXUnit: 'px', offsetYUnit: 'px',
        fontSize: 18, fontWeight: '400', fontFamily: 'Manrope',
        color: '#CCCCCC', textAlign: 'center',
        letterSpacing: '0.05em', lineHeight: 1.5,
        textTransform: 'none',
        rotation: 0, zIndex: 10,
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      },
      tablet: {
        visible: true,
        anchor: 'middle-center',
        offsetX: 0, offsetY: 15, offsetXUnit: 'px', offsetYUnit: 'px',
        fontSize: 16, fontWeight: '400', fontFamily: 'Manrope',
        color: '#CCCCCC', textAlign: 'center',
        letterSpacing: '0.05em', lineHeight: 1.5,
        textTransform: 'none',
        rotation: 0, zIndex: 10,
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      },
      mobile: {
        visible: false,
        anchor: 'middle-center',
        offsetX: 0, offsetY: 10, offsetXUnit: 'px', offsetYUnit: 'px',
        fontSize: 14, fontWeight: '400', fontFamily: 'Manrope',
        color: '#CCCCCC', textAlign: 'center',
        letterSpacing: '0.02em', lineHeight: 1.4,
        textTransform: 'none',
        rotation: 0, zIndex: 10,
        padding: { top: 0, right: 20, bottom: 0, left: 20 },
        margin: { top: 0, right: 0, bottom: 0, left: 0 }
      }
    }
  ],
  
  // CTA Button
  cta: {
    type: 'collection', // none | collection | product | product_bestselling | product_latest | custom_page | external
    text: 'SHOP NOW',
    targetId: '', // Collection/Product ID
    externalUrl: '',
    openInNewTab: false,
    desktop: {
      visible: true,
      anchor: 'middle-center',
      offsetX: 0, offsetY: 80, offsetXUnit: 'px', offsetYUnit: 'px',
      fontSize: 14, fontWeight: '700', fontFamily: 'Manrope',
      backgroundColor: '#FFFFFF', textColor: '#0E0E0E',
      borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 0,
      paddingX: 32, paddingY: 16,
      hoverBackgroundColor: 'transparent', hoverTextColor: '#FFFFFF',
      letterSpacing: '0.2em',
      zIndex: 10
    },
    tablet: {
      visible: true,
      anchor: 'middle-center',
      offsetX: 0, offsetY: 60, offsetXUnit: 'px', offsetYUnit: 'px',
      fontSize: 13, fontWeight: '700', fontFamily: 'Manrope',
      backgroundColor: '#FFFFFF', textColor: '#0E0E0E',
      borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 0,
      paddingX: 28, paddingY: 14,
      hoverBackgroundColor: 'transparent', hoverTextColor: '#FFFFFF',
      letterSpacing: '0.15em',
      zIndex: 10
    },
    mobile: {
      visible: true,
      anchor: 'middle-center',
      offsetX: 0, offsetY: 50, offsetXUnit: 'px', offsetYUnit: 'px',
      fontSize: 12, fontWeight: '700', fontFamily: 'Manrope',
      backgroundColor: '#FFFFFF', textColor: '#0E0E0E',
      borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 0,
      paddingX: 24, paddingY: 12,
      hoverBackgroundColor: 'transparent', hoverTextColor: '#FFFFFF',
      letterSpacing: '0.1em',
      zIndex: 10
    }
  }
});

// ============= 9-Point Anchor Selector =============
const AnchorSelector = ({ value, onChange }) => {
  return (
    <div className="grid grid-cols-3 gap-1 w-24">
      {ANCHOR_POSITIONS.map(pos => (
        <button
          key={pos.id}
          type="button"
          onClick={() => onChange(pos.id)}
          className={`w-7 h-7 border ${
            value === pos.id 
              ? 'bg-bone-white border-bone-white' 
              : 'bg-ash-grey/20 border-ash-grey/30 hover:border-ash-grey/50'
          }`}
          title={pos.label}
        >
          <div className={`w-2 h-2 mx-auto rounded-full ${value === pos.id ? 'bg-dheet-black' : 'bg-ash-grey/50'}`} />
        </button>
      ))}
    </div>
  );
};

// ============= Dimension Input with Unit =============
const DimensionInput = ({ label, value, unit, onValueChange, onUnitChange, min = 0, max = 2000 }) => (
  <div>
    <label className="block text-xs text-ash-grey uppercase mb-1">{label}</label>
    <div className="flex gap-1">
      <input
        type="number"
        value={value}
        onChange={(e) => onValueChange(parseFloat(e.target.value) || 0)}
        min={min}
        max={max}
        className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white w-16"
      />
      <select
        value={unit}
        onChange={(e) => onUnitChange(e.target.value)}
        className="bg-ash-grey/10 border border-ash-grey/20 px-1 py-1.5 text-xs text-bone-white"
      >
        {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
      </select>
    </div>
  </div>
);

// ============= Color Input =============
const ColorInput = ({ label, value, onChange }) => (
  <div>
    <label className="block text-xs text-ash-grey uppercase mb-1">{label}</label>
    <div className="flex gap-1">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-8 h-8 border border-ash-grey/20 cursor-pointer"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white font-mono uppercase"
      />
    </div>
  </div>
);

// ============= Media Upload Component =============
const MediaUploader = ({ mediaType, currentUrl, device, onUpload, onRemove }) => {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type and size
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const maxSize = isVideo ? 15 * 1024 * 1024 : 5 * 1024 * 1024; // 15MB video, 5MB image

    if (mediaType === 'image' && !isImage) {
      toast.error('Please upload an image file');
      return;
    }
    if (mediaType === 'video' && !isVideo) {
      toast.error('Please upload a video file');
      return;
    }
    if (file.size > maxSize) {
      toast.error(`File too large. Max size: ${isVideo ? '15MB' : '5MB'}`);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', mediaType);
      formData.append('device', device);

      const res = await axios.post(`${API}/admin/banner-media/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      onUpload(res.data.url);
      toast.success('Media uploaded successfully');
    } catch (err) {
      toast.error('Failed to upload media');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs text-ash-grey uppercase">{device} Media</label>
      {currentUrl ? (
        <div className="relative">
          {mediaType === 'image' ? (
            <img src={currentUrl} alt="" className="w-full h-24 object-cover rounded" />
          ) : (
            <video src={currentUrl} className="w-full h-24 object-cover rounded" muted />
          )}
          <button
            type="button"
            onClick={onRemove}
            className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center h-24 border border-dashed border-ash-grey/30 cursor-pointer hover:border-ash-grey/50">
          {uploading ? (
            <RefreshCw className="w-6 h-6 animate-spin text-ash-grey" />
          ) : (
            <>
              <Upload className="w-6 h-6 text-ash-grey mb-1" />
              <span className="text-xs text-ash-grey">Upload {mediaType}</span>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept={mediaType === 'image' ? 'image/*' : 'video/*'}
            onChange={handleUpload}
            className="hidden"
            disabled={uploading}
          />
        </label>
      )}
    </div>
  );
};

// ============= CTA Selector Component =============
const CTASelector = ({ banner, setBanner, collections, products }) => {
  const cta = banner.cta;

  const handleTypeChange = (type) => {
    setBanner({
      ...banner,
      cta: { ...cta, type, targetId: '', externalUrl: '' }
    });
  };

  const getGeneratedUrl = () => {
    switch (cta.type) {
      case 'collection':
        return cta.targetId ? `/shop?collection=${cta.targetId}` : '';
      case 'product':
        return cta.targetId ? `/product/${cta.targetId}` : '';
      case 'product_bestselling':
        const bestseller = products.find(p => p.bestseller);
        return bestseller ? `/product/${bestseller.id}` : '/shop';
      case 'product_latest':
        const latest = products[0]; // Assuming sorted by date
        return latest ? `/product/${latest.id}` : '/shop';
      case 'custom_page':
        return cta.targetId || '/';
      case 'external':
        return cta.externalUrl || '';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-3 bg-ash-grey/5 p-3 border border-ash-grey/20">
      <h4 className="font-bold text-sm uppercase flex items-center gap-2">
        <Link2 className="w-4 h-4" /> Smart CTA Link
      </h4>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">CTA Type</label>
          <select
            value={cta.type}
            onChange={(e) => handleTypeChange(e.target.value)}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
          >
            {CTA_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">Button Text</label>
          <input
            type="text"
            value={cta.text}
            onChange={(e) => setBanner({ ...banner, cta: { ...cta, text: e.target.value } })}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
          />
        </div>
      </div>

      {/* Target Selection based on type */}
      {cta.type === 'collection' && (
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">Select Collection</label>
          <select
            value={cta.targetId}
            onChange={(e) => setBanner({ ...banner, cta: { ...cta, targetId: e.target.value } })}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
          >
            <option value="">Choose collection...</option>
            {collections.map(c => <option key={c.id} value={c.slug || c.name}>{c.name}</option>)}
          </select>
        </div>
      )}

      {cta.type === 'product' && (
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">Select Product</label>
          <select
            value={cta.targetId}
            onChange={(e) => setBanner({ ...banner, cta: { ...cta, targetId: e.target.value } })}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
          >
            <option value="">Choose product...</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}

      {cta.type === 'custom_page' && (
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">Page Path</label>
          <input
            type="text"
            value={cta.targetId}
            onChange={(e) => setBanner({ ...banner, cta: { ...cta, targetId: e.target.value } })}
            placeholder="/about or /contact"
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
          />
        </div>
      )}

      {cta.type === 'external' && (
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">External URL</label>
          <input
            type="url"
            value={cta.externalUrl}
            onChange={(e) => setBanner({ ...banner, cta: { ...cta, externalUrl: e.target.value } })}
            placeholder="https://..."
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
          />
          <label className="flex items-center gap-2 mt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={cta.openInNewTab}
              onChange={(e) => setBanner({ ...banner, cta: { ...cta, openInNewTab: e.target.checked } })}
              className="w-4 h-4"
            />
            <span className="text-xs text-ash-grey">Open in new tab</span>
          </label>
        </div>
      )}

      {/* Generated URL Preview */}
      {cta.type !== 'none' && (
        <div className="bg-ash-grey/10 p-2 rounded">
          <p className="text-xs text-ash-grey">Generated URL:</p>
          <p className="text-sm font-mono text-green-400 break-all">{getGeneratedUrl() || '(select target)'}</p>
        </div>
      )}
    </div>
  );
};

// ============= Live Preview Component =============
const LivePreview = ({ banner, device }) => {
  const containerSettings = banner.container[device];
  const mediaSettings = banner.media[device];

  const getAnchorStyles = (anchor) => {
    const pos = ANCHOR_POSITIONS.find(p => p.id === anchor) || ANCHOR_POSITIONS[4];
    let styles = { position: 'absolute' };
    
    // Horizontal
    if (pos.x === 'left') styles.left = 0;
    else if (pos.x === 'center') { styles.left = '50%'; styles.transform = 'translateX(-50%)'; }
    else styles.right = 0;
    
    // Vertical
    if (pos.y === 'top') styles.top = 0;
    else if (pos.y === 'center') { 
      styles.top = '50%'; 
      styles.transform = styles.transform ? 'translate(-50%, -50%)' : 'translateY(-50%)';
    }
    else styles.bottom = 0;
    
    return styles;
  };

  const getElementStyles = (element) => {
    const settings = element[device];
    if (!settings.visible) return { display: 'none' };

    const anchorStyles = getAnchorStyles(settings.anchor);
    
    return {
      ...anchorStyles,
      transform: `${anchorStyles.transform || ''} translate(${settings.offsetX}${settings.offsetXUnit}, ${settings.offsetY}${settings.offsetYUnit}) rotate(${settings.rotation}deg)`.trim(),
      fontSize: `${settings.fontSize}px`,
      fontWeight: settings.fontWeight,
      fontFamily: settings.fontFamily,
      color: settings.color,
      textAlign: settings.textAlign,
      letterSpacing: settings.letterSpacing,
      lineHeight: settings.lineHeight,
      textTransform: settings.textTransform,
      zIndex: settings.zIndex,
      padding: `${settings.padding?.top || 0}px ${settings.padding?.right || 0}px ${settings.padding?.bottom || 0}px ${settings.padding?.left || 0}px`,
      margin: `${settings.margin?.top || 0}px ${settings.margin?.right || 0}px ${settings.margin?.bottom || 0}px ${settings.margin?.left || 0}px`,
    };
  };

  const getCtaStyles = () => {
    const settings = banner.cta[device];
    if (!settings.visible || banner.cta.type === 'none') return { display: 'none' };

    const anchorStyles = getAnchorStyles(settings.anchor);
    
    return {
      ...anchorStyles,
      transform: `${anchorStyles.transform || ''} translate(${settings.offsetX}${settings.offsetXUnit}, ${settings.offsetY}${settings.offsetYUnit})`.trim(),
      fontSize: `${settings.fontSize}px`,
      fontWeight: settings.fontWeight,
      fontFamily: settings.fontFamily,
      backgroundColor: settings.backgroundColor,
      color: settings.textColor,
      border: `${settings.borderWidth}px solid ${settings.borderColor}`,
      borderRadius: `${settings.borderRadius}px`,
      padding: `${settings.paddingY}px ${settings.paddingX}px`,
      letterSpacing: settings.letterSpacing,
      zIndex: settings.zIndex,
      cursor: 'pointer',
      textTransform: 'uppercase',
    };
  };

  const previewWidth = device === 'desktop' ? '100%' : device === 'tablet' ? '768px' : '375px';
  const previewScale = device === 'desktop' ? 1 : device === 'tablet' ? 0.8 : 0.6;

  return (
    <div className="bg-ash-grey/10 rounded-lg overflow-hidden">
      <div className="p-2 bg-ash-grey/20 text-xs text-ash-grey uppercase flex items-center justify-between">
        <span>Live Preview - {device}</span>
        <span>{containerSettings.width}{containerSettings.widthUnit} × {containerSettings.height}{containerSettings.heightUnit}</span>
      </div>
      <div 
        className="relative overflow-hidden mx-auto"
        style={{
          width: previewWidth,
          maxWidth: '100%',
          height: `${containerSettings.height}${containerSettings.heightUnit}`,
          minHeight: containerSettings.minHeight,
          maxHeight: Math.min(containerSettings.maxHeight, 400),
          backgroundColor: banner.container.backgroundColor,
          transform: `scale(${previewScale})`,
          transformOrigin: 'top center'
        }}
      >
        {/* Background Media */}
        {mediaSettings.url && (
          banner.media.type === 'image' ? (
            <img
              src={mediaSettings.url}
              alt=""
              className="absolute inset-0 w-full h-full"
              style={{
                objectFit: mediaSettings.objectFit,
                objectPosition: `${mediaSettings.focalPointX}% ${mediaSettings.focalPointY}%`
              }}
            />
          ) : (
            <video
              src={mediaSettings.url}
              autoPlay={banner.media.video.autoplay}
              muted={banner.media.video.muted}
              loop={banner.media.video.loop}
              playsInline={banner.media.video.playsinline}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )
        )}

        {/* Overlay for better text visibility */}
        <div className="absolute inset-0 bg-black/30" />

        {/* Text Elements */}
        {banner.elements.map(element => (
          <div key={element.id} style={getElementStyles(element)}>
            {element.content}
          </div>
        ))}

        {/* CTA Button */}
        <button style={getCtaStyles()}>
          {banner.cta.text}
        </button>
      </div>
    </div>
  );
};

// ============= Main Banner Builder Component =============
const BannerBuilder = ({ token }) => {
  const [banners, setBanners] = useState([]);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeDevice, setActiveDevice] = useState('desktop');
  const [activeSection, setActiveSection] = useState('container');
  const [collections, setCollections] = useState([]);
  const [products, setProducts] = useState([]);

  // Fetch banners
  const fetchBanners = useCallback(async () => {
    try {
      const [bannersRes, collectionsRes, productsRes] = await Promise.all([
        axios.get(`${API}/admin/banners`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/categories`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/products`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setBanners(bannersRes.data || []);
      setCollections(collectionsRes.data || []);
      setProducts(productsRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  // Create new banner
  const handleCreateBanner = () => {
    const newBanner = getDefaultBanner();
    setSelectedBanner(newBanner);
  };

  // Save banner
  const handleSaveBanner = async () => {
    if (!selectedBanner) return;
    
    setSaving(true);
    try {
      if (selectedBanner.id.startsWith('banner_')) {
        // New banner
        await axios.post(`${API}/admin/banners`, selectedBanner, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Banner created successfully');
      } else {
        // Existing banner
        await axios.put(`${API}/admin/banners/${selectedBanner.id}`, selectedBanner, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Banner saved');
      }
      fetchBanners();
    } catch (err) {
      toast.error('Failed to save banner');
    } finally {
      setSaving(false);
    }
  };

  // Delete banner
  const handleDeleteBanner = async (id) => {
    if (!window.confirm('Delete this banner?')) return;
    
    try {
      await axios.delete(`${API}/admin/banners/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Banner deleted');
      if (selectedBanner?.id === id) setSelectedBanner(null);
      fetchBanners();
    } catch (err) {
      toast.error('Failed to delete banner');
    }
  };

  // Update banner helper
  const updateBanner = (updates) => {
    setSelectedBanner(prev => ({ ...prev, ...updates }));
  };

  // Update element
  const updateElement = (elementId, deviceOrAll, updates) => {
    setSelectedBanner(prev => ({
      ...prev,
      elements: prev.elements.map(el => 
        el.id === elementId 
          ? { 
              ...el, 
              [deviceOrAll]: { ...el[deviceOrAll], ...updates }
            } 
          : el
      )
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin w-8 h-8 border-2 border-bone-white border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="banner-builder">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-syne font-bold text-xl uppercase flex items-center gap-2">
          <Image className="w-5 h-5" /> Visual Banner Builder
        </h2>
        <div className="flex gap-2">
          {selectedBanner && (
            <button
              onClick={handleSaveBanner}
              disabled={saving}
              className="flex items-center gap-2 bg-green-500/20 text-green-400 border border-green-500/30 px-4 py-2 text-sm font-bold uppercase hover:bg-green-500/30 disabled:opacity-50"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Banner
            </button>
          )}
          <button
            onClick={handleCreateBanner}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige"
          >
            <Plus className="w-4 h-4" /> New Banner
          </button>
        </div>
      </div>

      {/* Banner List */}
      {!selectedBanner && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banners.length === 0 ? (
            <div className="col-span-full text-center py-12 border border-dashed border-ash-grey/30">
              <Image className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
              <p className="text-ash-grey mb-4">No banners created yet</p>
              <button
                onClick={handleCreateBanner}
                className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase"
              >
                <Plus className="w-4 h-4" /> Create First Banner
              </button>
            </div>
          ) : (
            banners.map(banner => (
              <div 
                key={banner.id}
                className="border border-ash-grey/20 bg-ash-grey/5 overflow-hidden"
              >
                <div className="aspect-video bg-ash-grey/20 relative">
                  {banner.media?.desktop?.url ? (
                    <img src={banner.media.desktop.url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Image className="w-12 h-12 text-ash-grey/30" />
                    </div>
                  )}
                  <div className={`absolute top-2 right-2 px-2 py-1 text-xs font-bold uppercase ${
                    banner.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {banner.is_active ? 'Active' : 'Inactive'}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-bone-white mb-2">{banner.name}</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedBanner(banner)}
                      className="flex-1 bg-ash-grey/20 text-ash-grey px-3 py-2 text-xs font-bold uppercase hover:bg-ash-grey/30 hover:text-bone-white"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteBanner(banner.id)}
                      className="px-3 py-2 text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Banner Editor */}
      {selectedBanner && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Editor Panel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSelectedBanner(null)}
                className="flex items-center gap-2 text-ash-grey hover:text-bone-white text-sm"
              >
                ← Back to Banners
              </button>
              <input
                type="text"
                value={selectedBanner.name}
                onChange={(e) => updateBanner({ name: e.target.value })}
                className="bg-transparent border-b border-ash-grey/30 px-2 py-1 text-lg font-bold text-bone-white focus:border-bone-white focus:outline-none"
              />
            </div>

            {/* Device Selector */}
            <div className="flex gap-2 border-b border-ash-grey/20 pb-4">
              {[
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' }
              ].map(d => {
                const Icon = d.icon;
                return (
                  <button
                    key={d.id}
                    onClick={() => setActiveDevice(d.id)}
                    className={`flex items-center gap-2 px-4 py-2 text-sm ${
                      activeDevice === d.id
                        ? 'bg-bone-white text-dheet-black'
                        : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {d.label}
                  </button>
                );
              })}
            </div>

            {/* Section Tabs */}
            <div className="flex flex-wrap gap-1">
              {[
                { id: 'container', icon: Maximize2, label: 'Container' },
                { id: 'media', icon: Image, label: 'Media' },
                { id: 'text', icon: Type, label: 'Text' },
                { id: 'cta', icon: MousePointer2, label: 'CTA' }
              ].map(s => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    onClick={() => setActiveSection(s.id)}
                    className={`flex items-center gap-1 px-3 py-2 text-xs font-bold uppercase ${
                      activeSection === s.id
                        ? 'bg-ash-grey/30 text-bone-white'
                        : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
                    }`}
                  >
                    <Icon className="w-3 h-3" /> {s.label}
                  </button>
                );
              })}
            </div>

            {/* Container Settings */}
            {activeSection === 'container' && (
              <div className="space-y-4 p-4 bg-ash-grey/5 border border-ash-grey/20">
                <h4 className="font-bold text-sm uppercase">Container Settings ({activeDevice})</h4>
                <div className="grid grid-cols-2 gap-3">
                  <DimensionInput
                    label="Height"
                    value={selectedBanner.container[activeDevice].height}
                    unit={selectedBanner.container[activeDevice].heightUnit}
                    onValueChange={(v) => updateBanner({
                      container: {
                        ...selectedBanner.container,
                        [activeDevice]: { ...selectedBanner.container[activeDevice], height: v }
                      }
                    })}
                    onUnitChange={(u) => updateBanner({
                      container: {
                        ...selectedBanner.container,
                        [activeDevice]: { ...selectedBanner.container[activeDevice], heightUnit: u }
                      }
                    })}
                  />
                  <DimensionInput
                    label="Width"
                    value={selectedBanner.container[activeDevice].width}
                    unit={selectedBanner.container[activeDevice].widthUnit}
                    onValueChange={(v) => updateBanner({
                      container: {
                        ...selectedBanner.container,
                        [activeDevice]: { ...selectedBanner.container[activeDevice], width: v }
                      }
                    })}
                    onUnitChange={(u) => updateBanner({
                      container: {
                        ...selectedBanner.container,
                        [activeDevice]: { ...selectedBanner.container[activeDevice], widthUnit: u }
                      }
                    })}
                  />
                  <DimensionInput
                    label="Min Height"
                    value={selectedBanner.container[activeDevice].minHeight}
                    unit="px"
                    onValueChange={(v) => updateBanner({
                      container: {
                        ...selectedBanner.container,
                        [activeDevice]: { ...selectedBanner.container[activeDevice], minHeight: v }
                      }
                    })}
                    onUnitChange={() => {}}
                  />
                  <DimensionInput
                    label="Max Height"
                    value={selectedBanner.container[activeDevice].maxHeight}
                    unit="px"
                    onValueChange={(v) => updateBanner({
                      container: {
                        ...selectedBanner.container,
                        [activeDevice]: { ...selectedBanner.container[activeDevice], maxHeight: v }
                      }
                    })}
                    onUnitChange={() => {}}
                  />
                </div>
                <ColorInput
                  label="Background Color"
                  value={selectedBanner.container.backgroundColor}
                  onChange={(c) => updateBanner({
                    container: { ...selectedBanner.container, backgroundColor: c }
                  })}
                />
              </div>
            )}

            {/* Media Settings */}
            {activeSection === 'media' && (
              <div className="space-y-4 p-4 bg-ash-grey/5 border border-ash-grey/20">
                <h4 className="font-bold text-sm uppercase">Media Settings</h4>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={selectedBanner.media.type === 'image'}
                      onChange={() => updateBanner({
                        media: { ...selectedBanner.media, type: 'image' }
                      })}
                      className="w-4 h-4"
                    />
                    <Image className="w-4 h-4" /> Image
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={selectedBanner.media.type === 'video'}
                      onChange={() => updateBanner({
                        media: { ...selectedBanner.media, type: 'video' }
                      })}
                      className="w-4 h-4"
                    />
                    <Video className="w-4 h-4" /> Video
                  </label>
                </div>

                <MediaUploader
                  mediaType={selectedBanner.media.type}
                  currentUrl={selectedBanner.media[activeDevice].url}
                  device={activeDevice}
                  onUpload={(url) => updateBanner({
                    media: {
                      ...selectedBanner.media,
                      [activeDevice]: { ...selectedBanner.media[activeDevice], url }
                    }
                  })}
                  onRemove={() => updateBanner({
                    media: {
                      ...selectedBanner.media,
                      [activeDevice]: { ...selectedBanner.media[activeDevice], url: '' }
                    }
                  })}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Object Fit</label>
                    <select
                      value={selectedBanner.media[activeDevice].objectFit}
                      onChange={(e) => updateBanner({
                        media: {
                          ...selectedBanner.media,
                          [activeDevice]: { ...selectedBanner.media[activeDevice], objectFit: e.target.value }
                        }
                      })}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                    >
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                      <option value="fill">Fill</option>
                      <option value="none">None</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Focal Point</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={selectedBanner.media[activeDevice].focalPointX}
                        onChange={(e) => updateBanner({
                          media: {
                            ...selectedBanner.media,
                            [activeDevice]: { ...selectedBanner.media[activeDevice], focalPointX: parseInt(e.target.value) }
                          }
                        })}
                        className="w-16 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        placeholder="X%"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={selectedBanner.media[activeDevice].focalPointY}
                        onChange={(e) => updateBanner({
                          media: {
                            ...selectedBanner.media,
                            [activeDevice]: { ...selectedBanner.media[activeDevice], focalPointY: parseInt(e.target.value) }
                          }
                        })}
                        className="w-16 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        placeholder="Y%"
                      />
                    </div>
                  </div>
                </div>

                {selectedBanner.media.type === 'video' && (
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-ash-grey/20">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedBanner.media.video.autoplay}
                        onChange={(e) => updateBanner({
                          media: { ...selectedBanner.media, video: { ...selectedBanner.media.video, autoplay: e.target.checked } }
                        })}
                        className="w-4 h-4"
                      />
                      <span className="text-xs text-bone-white">Autoplay (muted)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedBanner.media.video.loop}
                        onChange={(e) => updateBanner({
                          media: { ...selectedBanner.media, video: { ...selectedBanner.media.video, loop: e.target.checked } }
                        })}
                        className="w-4 h-4"
                      />
                      <span className="text-xs text-bone-white">Loop</span>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Text Elements Settings */}
            {activeSection === 'text' && (
              <div className="space-y-4">
                {selectedBanner.elements.map((element, idx) => (
                  <div key={element.id} className="p-4 bg-ash-grey/5 border border-ash-grey/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm uppercase">{element.type}</h4>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={element[activeDevice].visible}
                          onChange={(e) => updateElement(element.id, activeDevice, { visible: e.target.checked })}
                          className="w-4 h-4"
                        />
                        <span className="text-xs">{element[activeDevice].visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs text-ash-grey uppercase mb-1">Content</label>
                      <input
                        type="text"
                        value={element.content}
                        onChange={(e) => {
                          setSelectedBanner(prev => ({
                            ...prev,
                            elements: prev.elements.map(el => 
                              el.id === element.id ? { ...el, content: e.target.value } : el
                            )
                          }));
                        }}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Anchor</label>
                        <AnchorSelector
                          value={element[activeDevice].anchor}
                          onChange={(v) => updateElement(element.id, activeDevice, { anchor: v })}
                        />
                      </div>
                      <div className="space-y-2">
                        <DimensionInput
                          label="Offset X"
                          value={element[activeDevice].offsetX}
                          unit={element[activeDevice].offsetXUnit}
                          onValueChange={(v) => updateElement(element.id, activeDevice, { offsetX: v })}
                          onUnitChange={(u) => updateElement(element.id, activeDevice, { offsetXUnit: u })}
                          min={-500}
                          max={500}
                        />
                        <DimensionInput
                          label="Offset Y"
                          value={element[activeDevice].offsetY}
                          unit={element[activeDevice].offsetYUnit}
                          onValueChange={(v) => updateElement(element.id, activeDevice, { offsetY: v })}
                          onUnitChange={(u) => updateElement(element.id, activeDevice, { offsetYUnit: u })}
                          min={-500}
                          max={500}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Font Size</label>
                        <input
                          type="number"
                          min="8"
                          max="200"
                          value={element[activeDevice].fontSize}
                          onChange={(e) => updateElement(element.id, activeDevice, { fontSize: parseInt(e.target.value) })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Weight</label>
                        <select
                          value={element[activeDevice].fontWeight}
                          onChange={(e) => updateElement(element.id, activeDevice, { fontWeight: e.target.value })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        >
                          <option value="300">Light</option>
                          <option value="400">Regular</option>
                          <option value="500">Medium</option>
                          <option value="600">Semi Bold</option>
                          <option value="700">Bold</option>
                          <option value="800">Extra Bold</option>
                        </select>
                      </div>
                      <ColorInput
                        label="Color"
                        value={element[activeDevice].color}
                        onChange={(c) => updateElement(element.id, activeDevice, { color: c })}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Align</label>
                        <div className="flex gap-1">
                          {['left', 'center', 'right'].map(align => (
                            <button
                              key={align}
                              type="button"
                              onClick={() => updateElement(element.id, activeDevice, { textAlign: align })}
                              className={`flex-1 p-2 border ${
                                element[activeDevice].textAlign === align
                                  ? 'bg-bone-white/20 border-bone-white/50'
                                  : 'border-ash-grey/30'
                              }`}
                            >
                              {align === 'left' && <AlignLeft className="w-4 h-4 mx-auto" />}
                              {align === 'center' && <AlignCenter className="w-4 h-4 mx-auto" />}
                              {align === 'right' && <AlignRight className="w-4 h-4 mx-auto" />}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Transform</label>
                        <select
                          value={element[activeDevice].textTransform}
                          onChange={(e) => updateElement(element.id, activeDevice, { textTransform: e.target.value })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        >
                          <option value="none">None</option>
                          <option value="uppercase">UPPERCASE</option>
                          <option value="lowercase">lowercase</option>
                          <option value="capitalize">Capitalize</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Z-Index</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={element[activeDevice].zIndex}
                          onChange={(e) => updateElement(element.id, activeDevice, { zIndex: parseInt(e.target.value) })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CTA Settings */}
            {activeSection === 'cta' && (
              <div className="space-y-4">
                <CTASelector
                  banner={selectedBanner}
                  setBanner={setSelectedBanner}
                  collections={collections}
                  products={products}
                />

                {selectedBanner.cta.type !== 'none' && (
                  <div className="p-4 bg-ash-grey/5 border border-ash-grey/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm uppercase">Button Style ({activeDevice})</h4>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedBanner.cta[activeDevice].visible}
                          onChange={(e) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], visible: e.target.checked }
                            }
                          })}
                          className="w-4 h-4"
                        />
                        <span className="text-xs">Visible</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Anchor</label>
                        <AnchorSelector
                          value={selectedBanner.cta[activeDevice].anchor}
                          onChange={(v) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], anchor: v }
                            }
                          })}
                        />
                      </div>
                      <div className="space-y-2">
                        <DimensionInput
                          label="Offset X"
                          value={selectedBanner.cta[activeDevice].offsetX}
                          unit={selectedBanner.cta[activeDevice].offsetXUnit}
                          onValueChange={(v) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], offsetX: v }
                            }
                          })}
                          onUnitChange={(u) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], offsetXUnit: u }
                            }
                          })}
                          min={-500}
                          max={500}
                        />
                        <DimensionInput
                          label="Offset Y"
                          value={selectedBanner.cta[activeDevice].offsetY}
                          unit={selectedBanner.cta[activeDevice].offsetYUnit}
                          onValueChange={(v) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], offsetY: v }
                            }
                          })}
                          onUnitChange={(u) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], offsetYUnit: u }
                            }
                          })}
                          min={-500}
                          max={500}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <ColorInput
                        label="Background"
                        value={selectedBanner.cta[activeDevice].backgroundColor}
                        onChange={(c) => updateBanner({
                          cta: {
                            ...selectedBanner.cta,
                            [activeDevice]: { ...selectedBanner.cta[activeDevice], backgroundColor: c }
                          }
                        })}
                      />
                      <ColorInput
                        label="Text Color"
                        value={selectedBanner.cta[activeDevice].textColor}
                        onChange={(c) => updateBanner({
                          cta: {
                            ...selectedBanner.cta,
                            [activeDevice]: { ...selectedBanner.cta[activeDevice], textColor: c }
                          }
                        })}
                      />
                      <ColorInput
                        label="Border"
                        value={selectedBanner.cta[activeDevice].borderColor}
                        onChange={(c) => updateBanner({
                          cta: {
                            ...selectedBanner.cta,
                            [activeDevice]: { ...selectedBanner.cta[activeDevice], borderColor: c }
                          }
                        })}
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Padding X</label>
                        <input
                          type="number"
                          value={selectedBanner.cta[activeDevice].paddingX}
                          onChange={(e) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], paddingX: parseInt(e.target.value) }
                            }
                          })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Padding Y</label>
                        <input
                          type="number"
                          value={selectedBanner.cta[activeDevice].paddingY}
                          onChange={(e) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], paddingY: parseInt(e.target.value) }
                            }
                          })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Border Width</label>
                        <input
                          type="number"
                          value={selectedBanner.cta[activeDevice].borderWidth}
                          onChange={(e) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], borderWidth: parseInt(e.target.value) }
                            }
                          })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-1">Radius</label>
                        <input
                          type="number"
                          value={selectedBanner.cta[activeDevice].borderRadius}
                          onChange={(e) => updateBanner({
                            cta: {
                              ...selectedBanner.cta,
                              [activeDevice]: { ...selectedBanner.cta[activeDevice], borderRadius: parseInt(e.target.value) }
                            }
                          })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Status Toggle */}
            <div className="flex items-center justify-between p-4 bg-ash-grey/5 border border-ash-grey/20">
              <span className="text-sm font-bold uppercase">Banner Status</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBanner.is_active}
                  onChange={(e) => updateBanner({ is_active: e.target.checked })}
                  className="w-5 h-5"
                />
                <span className={`text-sm font-bold ${selectedBanner.is_active ? 'text-green-400' : 'text-red-400'}`}>
                  {selectedBanner.is_active ? 'Active' : 'Inactive'}
                </span>
              </label>
            </div>
          </div>

          {/* Live Preview Panel */}
          <div className="space-y-4">
            <LivePreview banner={selectedBanner} device={activeDevice} />
          </div>
        </div>
      )}
    </div>
  );
};

export default BannerBuilder;
