/**
 * HOMEPAGE MANAGER - SINGLE SOURCE OF TRUTH FOR FRONTEND HOMEPAGE
 * ================================================================
 * This is THE ONLY place to manage homepage content.
 * All changes reflect INSTANTLY on the frontend.
 * 
 * Features:
 * - Multiple homepage sections (Hero, Banner, Video, Collection, Product Grid, Text)
 * - Drag-and-drop reordering
 * - Enable/disable sections
 * - Direct image/video uploads
 * - Device-specific settings (Desktop, Tablet, Mobile)
 * - Full sizing controls (height, padding, margin - all sides)
 * - Image/video position controls
 * - Text & CTA customization
 * - Campaign integration
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Home, Plus, Trash2, Edit2, Eye, EyeOff, Upload, X, Save, GripVertical,
  Monitor, Tablet, Smartphone, Layers, Type, Link2, Settings, Image as ImageIcon,
  RefreshCw, ChevronDown, ChevronUp, Video, Move, Maximize2, AlignLeft,
  AlignCenter, AlignRight, AlignVerticalJustifyStart, AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd, ShoppingBag, Grid, FileText, Play
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Section types available
const SECTION_TYPES = [
  { value: 'hero_banner', label: 'Hero Banner', icon: ImageIcon, description: 'Full-width hero section with image/video' },
  { value: 'banner', label: 'Banner', icon: ImageIcon, description: 'Standard promotional banner' },
  { value: 'video_banner', label: 'Video Banner', icon: Video, description: 'Video background section' },
  { value: 'collection', label: 'Collection Grid', icon: Grid, description: 'Display product collections' },
  { value: 'product_grid', label: 'Product Grid', icon: ShoppingBag, description: 'Featured products grid' },
  { value: 'text_section', label: 'Text Section', icon: FileText, description: 'Rich text content block' },
  { value: 'cta_banner', label: 'CTA Banner', icon: Play, description: 'Call-to-action banner' }
];

// Default section structure
const getDefaultSection = (type) => ({
  id: `section_${Date.now()}`,
  type,
  name: SECTION_TYPES.find(t => t.value === type)?.label || 'New Section',
  is_active: true,
  priority: 0,
  campaign_id: null,
  
  // Container settings per device
  container: {
    desktop: { height: '80vh', minHeight: '400px', maxHeight: '800px' },
    tablet: { height: '70vh', minHeight: '350px', maxHeight: '600px' },
    mobile: { height: '60vh', minHeight: '300px', maxHeight: '500px' },
    backgroundColor: '#1a1a1a',
    fullWidth: true
  },
  
  // Spacing per device (all sides)
  spacing: {
    desktop: { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 },
    tablet: { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 },
    mobile: { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 }
  },
  
  // Media per device
  media: {
    type: type.includes('video') ? 'video' : 'image',
    desktop: { url: '', objectFit: 'cover', positionX: 50, positionY: 50 },
    tablet: { url: '', objectFit: 'cover', positionX: 50, positionY: 50 },
    mobile: { url: '', objectFit: 'cover', positionX: 50, positionY: 50 },
    videoSettings: { autoplay: true, muted: true, loop: true, controls: false }
  },
  
  // Overlay
  overlay: {
    enabled: true,
    color: '#000000',
    opacity: 40,
    zIndex: 1
  },
  
  // Text content per device
  text: {
    heading: {
      content: '',
      desktop: { fontSize: '56px', fontWeight: '700', color: '#ffffff', alignH: 'center', alignV: 'center', posX: 50, posY: 40 },
      tablet: { fontSize: '42px', fontWeight: '700', color: '#ffffff', alignH: 'center', alignV: 'center', posX: 50, posY: 40 },
      mobile: { fontSize: '32px', fontWeight: '700', color: '#ffffff', alignH: 'center', alignV: 'center', posX: 50, posY: 40 },
      zIndex: 2
    },
    subheading: {
      content: '',
      desktop: { fontSize: '20px', fontWeight: '400', color: '#cccccc', alignH: 'center', alignV: 'center', posX: 50, posY: 52 },
      tablet: { fontSize: '18px', fontWeight: '400', color: '#cccccc', alignH: 'center', alignV: 'center', posX: 50, posY: 52 },
      mobile: { fontSize: '16px', fontWeight: '400', color: '#cccccc', alignH: 'center', alignV: 'center', posX: 50, posY: 52 },
      zIndex: 2
    }
  },
  
  // CTA Button
  cta: {
    enabled: false,
    text: 'Shop Now',
    linkType: 'collection', // collection, product, external
    link: '',
    desktop: { posX: 50, posY: 68, fontSize: '14px', paddingX: 32, paddingY: 16 },
    tablet: { posX: 50, posY: 68, fontSize: '14px', paddingX: 28, paddingY: 14 },
    mobile: { posX: 50, posY: 68, fontSize: '12px', paddingX: 24, paddingY: 12 },
    style: {
      backgroundColor: '#ffffff',
      textColor: '#000000',
      hoverBg: '#f0f0f0',
      hoverText: '#000000',
      borderRadius: 0
    },
    zIndex: 3
  },
  
  // Collection/Product grid settings
  grid: {
    type: 'collection', // collection or products
    collectionId: '',
    productIds: [],
    columns: { desktop: 4, tablet: 3, mobile: 2 },
    limit: 8,
    showTitle: true,
    showPrice: true
  },
  
  // Rich text for text sections
  richText: {
    content: '',
    desktop: { fontSize: '16px', lineHeight: '1.6' },
    tablet: { fontSize: '15px', lineHeight: '1.6' },
    mobile: { fontSize: '14px', lineHeight: '1.5' }
  }
});

// ============= Media Uploader Component =============
const MediaUploader = ({ url, type, device, onUpload, onRemove }) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    
    if (!isVideo && !isImage) {
      toast.error('Please upload an image or video file');
      return;
    }

    const maxSize = isVideo ? 50 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`File too large. Max: ${isVideo ? '50MB' : '5MB'}`);
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', isVideo ? 'video' : 'image');
    formData.append('device', device);

    try {
      const res = await axios.post(`${API}/admin/homepage/media/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onUpload(res.data.url, isVideo ? 'video' : 'image');
      toast.success(`${device} media uploaded`);
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative aspect-video bg-ash-grey/10 border border-ash-grey/20 overflow-hidden">
        {url ? (
          type === 'video' ? (
            <video src={url} className="w-full h-full object-cover" muted autoPlay loop />
          ) : (
            <img src={url} alt="" className="w-full h-full object-cover" />
          )
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-ash-grey">
            <ImageIcon className="w-8 h-8 opacity-50 mb-2" />
            <span className="text-xs uppercase">{device}</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-white" />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <input ref={inputRef} type="file" accept="image/*,video/mp4,video/webm" onChange={handleUpload} className="hidden" />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex-1 flex items-center justify-center gap-1 bg-ash-grey/20 px-2 py-1.5 text-xs font-bold uppercase hover:bg-ash-grey/30 disabled:opacity-50"
        >
          <Upload className="w-3 h-3" /> {url ? 'Replace' : 'Upload'}
        </button>
        {url && (
          <button onClick={onRemove} className="px-2 py-1.5 text-red-400 hover:bg-red-500/20">
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};

// ============= Spacing Controls Component =============
const SpacingControls = ({ label, values, onChange }) => {
  const sides = [
    { key: `${label.toLowerCase()}Top`, label: 'Top' },
    { key: `${label.toLowerCase()}Right`, label: 'Right' },
    { key: `${label.toLowerCase()}Bottom`, label: 'Bottom' },
    { key: `${label.toLowerCase()}Left`, label: 'Left' }
  ];

  return (
    <div>
      <label className="text-xs text-ash-grey uppercase mb-2 block">{label} (px)</label>
      <div className="grid grid-cols-4 gap-2">
        {sides.map(side => (
          <div key={side.key}>
            <span className="text-[10px] text-ash-grey block mb-1">{side.label}</span>
            <input
              type="number"
              value={values[side.key] || 0}
              onChange={(e) => onChange(side.key, parseInt(e.target.value) || 0)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white text-center"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

// ============= Section Editor Modal =============
const SectionEditor = ({ section, campaigns, collections, onSave, onCancel }) => {
  const [data, setData] = useState(section);
  const [activeDevice, setActiveDevice] = useState('desktop');
  const [activeTab, setActiveTab] = useState('container');
  const [saving, setSaving] = useState(false);

  const updateField = (path, value) => {
    setData(prev => {
      const newData = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let obj = newData;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!obj[keys[i]]) obj[keys[i]] = {};
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      return newData;
    });
  };

  const handleSave = async () => {
    if (!data.name?.trim()) {
      toast.error('Section name is required');
      return;
    }
    setSaving(true);
    try {
      await onSave(data);
    } finally {
      setSaving(false);
    }
  };

  const devices = [
    { id: 'desktop', icon: Monitor },
    { id: 'tablet', icon: Tablet },
    { id: 'mobile', icon: Smartphone }
  ];

  const tabs = [
    { id: 'container', label: 'Size', icon: Maximize2 },
    { id: 'spacing', label: 'Spacing', icon: Move },
    { id: 'media', label: 'Media', icon: ImageIcon },
    { id: 'overlay', label: 'Overlay', icon: Layers },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'cta', label: 'CTA', icon: Link2 },
    { id: 'advanced', label: 'Advanced', icon: Settings }
  ];

  const isBannerType = ['hero_banner', 'banner', 'video_banner', 'cta_banner'].includes(data.type);

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex">
      {/* Editor Panel */}
      <div className="w-[500px] bg-dheet-black border-r border-ash-grey/20 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-ash-grey/20">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-syne font-bold text-lg uppercase">Edit Section</h2>
            <button onClick={onCancel} className="p-2 hover:bg-ash-grey/20"><X className="w-5 h-5" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-ash-grey uppercase mb-1 block">Name</label>
              <input
                type="text"
                value={data.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
            <div>
              <label className="text-xs text-ash-grey uppercase mb-1 block">Campaign</label>
              <select
                value={data.campaign_id || ''}
                onChange={(e) => updateField('campaign_id', e.target.value || null)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              >
                <option value="">None</option>
                {campaigns?.filter(c => c.is_active && c.show_on_homepage).map(c => (
                  <option key={c.id} value={c.id}>{c.name || c.code}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Device Selector */}
        <div className="flex border-b border-ash-grey/20">
          {devices.map(d => {
            const Icon = d.icon;
            return (
              <button
                key={d.id}
                onClick={() => setActiveDevice(d.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase ${
                  activeDevice === d.id ? 'bg-bone-white text-dheet-black' : 'text-ash-grey hover:text-bone-white'
                }`}
              >
                <Icon className="w-4 h-4" /> {d.id}
              </button>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 p-2 border-b border-ash-grey/20 bg-ash-grey/5">
          {tabs.filter(t => isBannerType || !['media', 'overlay', 'text', 'cta'].includes(t.id)).map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold uppercase ${
                  activeTab === tab.id ? 'bg-ash-grey/30 text-bone-white' : 'text-ash-grey hover:text-bone-white'
                }`}
              >
                <Icon className="w-3 h-3" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Container Tab */}
          {activeTab === 'container' && (
            <div className="space-y-4">
              <h4 className="text-xs text-ash-grey uppercase font-bold">Container Size ({activeDevice})</h4>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-ash-grey">Height</label>
                  <input
                    type="text"
                    value={data.container?.[activeDevice]?.height || ''}
                    onChange={(e) => updateField(`container.${activeDevice}.height`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                    placeholder="80vh"
                  />
                </div>
                <div>
                  <label className="text-xs text-ash-grey">Min Height</label>
                  <input
                    type="text"
                    value={data.container?.[activeDevice]?.minHeight || ''}
                    onChange={(e) => updateField(`container.${activeDevice}.minHeight`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                    placeholder="400px"
                  />
                </div>
                <div>
                  <label className="text-xs text-ash-grey">Max Height</label>
                  <input
                    type="text"
                    value={data.container?.[activeDevice]?.maxHeight || ''}
                    onChange={(e) => updateField(`container.${activeDevice}.maxHeight`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                    placeholder="800px"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-ash-grey">Background Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={data.container?.backgroundColor || '#1a1a1a'}
                    onChange={(e) => updateField('container.backgroundColor', e.target.value)}
                    className="w-12 h-9 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={data.container?.backgroundColor || '#1a1a1a'}
                    onChange={(e) => updateField('container.backgroundColor', e.target.value)}
                    className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Spacing Tab */}
          {activeTab === 'spacing' && (
            <div className="space-y-6">
              <SpacingControls
                label="Padding"
                values={data.spacing?.[activeDevice] || {}}
                onChange={(key, val) => updateField(`spacing.${activeDevice}.${key}`, val)}
              />
              <SpacingControls
                label="Margin"
                values={data.spacing?.[activeDevice] || {}}
                onChange={(key, val) => updateField(`spacing.${activeDevice}.${key}`, val)}
              />
            </div>
          )}

          {/* Media Tab */}
          {activeTab === 'media' && isBannerType && (
            <div className="space-y-4">
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => updateField('media.type', 'image')}
                  className={`flex-1 py-2 text-xs font-bold uppercase ${
                    data.media?.type === 'image' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/20 text-ash-grey'
                  }`}
                >
                  <ImageIcon className="w-4 h-4 inline mr-1" /> Image
                </button>
                <button
                  onClick={() => updateField('media.type', 'video')}
                  className={`flex-1 py-2 text-xs font-bold uppercase ${
                    data.media?.type === 'video' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/20 text-ash-grey'
                  }`}
                >
                  <Video className="w-4 h-4 inline mr-1" /> Video
                </button>
              </div>

              <h4 className="text-xs text-ash-grey uppercase font-bold">{activeDevice} Media</h4>
              <MediaUploader
                url={data.media?.[activeDevice]?.url}
                type={data.media?.type}
                device={activeDevice}
                onUpload={(url, mediaType) => {
                  updateField(`media.${activeDevice}.url`, url);
                  updateField('media.type', mediaType);
                }}
                onRemove={() => updateField(`media.${activeDevice}.url`, '')}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-ash-grey">Object Fit</label>
                  <select
                    value={data.media?.[activeDevice]?.objectFit || 'cover'}
                    onChange={(e) => updateField(`media.${activeDevice}.objectFit`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                    <option value="fill">Fill</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-ash-grey">X Position (%)</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={data.media?.[activeDevice]?.positionX || 50}
                  onChange={(e) => updateField(`media.${activeDevice}.positionX`, parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-ash-grey">
                  <span>Left</span>
                  <span>{data.media?.[activeDevice]?.positionX || 50}%</span>
                  <span>Right</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-ash-grey">Y Position (%)</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={data.media?.[activeDevice]?.positionY || 50}
                  onChange={(e) => updateField(`media.${activeDevice}.positionY`, parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-ash-grey">
                  <span>Top</span>
                  <span>{data.media?.[activeDevice]?.positionY || 50}%</span>
                  <span>Bottom</span>
                </div>
              </div>

              {data.media?.type === 'video' && (
                <div className="space-y-2 border-t border-ash-grey/20 pt-4">
                  <h5 className="text-xs text-ash-grey uppercase">Video Settings</h5>
                  <div className="flex flex-wrap gap-4">
                    {['autoplay', 'muted', 'loop', 'controls'].map(opt => (
                      <label key={opt} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={data.media?.videoSettings?.[opt] ?? (opt !== 'controls')}
                          onChange={(e) => updateField(`media.videoSettings.${opt}`, e.target.checked)}
                          className="w-4 h-4"
                        />
                        {opt.charAt(0).toUpperCase() + opt.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Overlay Tab */}
          {activeTab === 'overlay' && isBannerType && (
            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.overlay?.enabled ?? true}
                  onChange={(e) => updateField('overlay.enabled', e.target.checked)}
                  className="w-5 h-5"
                />
                <span className="font-bold">Enable Overlay</span>
              </label>

              {data.overlay?.enabled && (
                <>
                  <div>
                    <label className="text-xs text-ash-grey">Color</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={data.overlay?.color || '#000000'}
                        onChange={(e) => updateField('overlay.color', e.target.value)}
                        className="w-12 h-9 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={data.overlay?.color || '#000000'}
                        onChange={(e) => updateField('overlay.color', e.target.value)}
                        className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Opacity ({data.overlay?.opacity || 40}%)</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={data.overlay?.opacity || 40}
                      onChange={(e) => updateField('overlay.opacity', parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Z-Index</label>
                    <input
                      type="number"
                      value={data.overlay?.zIndex || 1}
                      onChange={(e) => updateField('overlay.zIndex', parseInt(e.target.value))}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Text Tab */}
          {activeTab === 'text' && isBannerType && (
            <div className="space-y-6">
              {/* Heading */}
              <div className="space-y-3">
                <h4 className="text-xs text-ash-grey uppercase font-bold">Heading</h4>
                <input
                  type="text"
                  value={data.text?.heading?.content || ''}
                  onChange={(e) => updateField('text.heading.content', e.target.value)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                  placeholder="Enter heading..."
                />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">Font Size</label>
                    <input
                      type="text"
                      value={data.text?.heading?.[activeDevice]?.fontSize || ''}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.fontSize`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Weight</label>
                    <select
                      value={data.text?.heading?.[activeDevice]?.fontWeight || '700'}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.fontWeight`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    >
                      {['300', '400', '500', '600', '700', '800', '900'].map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Color</label>
                    <input
                      type="color"
                      value={data.text?.heading?.[activeDevice]?.color || '#ffffff'}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.color`, e.target.value)}
                      className="w-full h-7 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">H-Align</label>
                    <div className="flex gap-1">
                      {[{ v: 'left', i: AlignLeft }, { v: 'center', i: AlignCenter }, { v: 'right', i: AlignRight }].map(a => {
                        const Icon = a.i;
                        return (
                          <button
                            key={a.v}
                            onClick={() => updateField(`text.heading.${activeDevice}.alignH`, a.v)}
                            className={`flex-1 p-2 ${data.text?.heading?.[activeDevice]?.alignH === a.v ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/20'}`}
                          >
                            <Icon className="w-4 h-4 mx-auto" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">V-Align</label>
                    <div className="flex gap-1">
                      {[{ v: 'top', i: AlignVerticalJustifyStart }, { v: 'center', i: AlignVerticalJustifyCenter }, { v: 'bottom', i: AlignVerticalJustifyEnd }].map(a => {
                        const Icon = a.i;
                        return (
                          <button
                            key={a.v}
                            onClick={() => updateField(`text.heading.${activeDevice}.alignV`, a.v)}
                            className={`flex-1 p-2 ${data.text?.heading?.[activeDevice]?.alignV === a.v ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/20'}`}
                          >
                            <Icon className="w-4 h-4 mx-auto" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">X Position ({data.text?.heading?.[activeDevice]?.posX || 50}%)</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={data.text?.heading?.[activeDevice]?.posX || 50}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.posX`, parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Y Position ({data.text?.heading?.[activeDevice]?.posY || 40}%)</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={data.text?.heading?.[activeDevice]?.posY || 40}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.posY`, parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Subheading */}
              <div className="space-y-3 border-t border-ash-grey/20 pt-4">
                <h4 className="text-xs text-ash-grey uppercase font-bold">Subheading</h4>
                <input
                  type="text"
                  value={data.text?.subheading?.content || ''}
                  onChange={(e) => updateField('text.subheading.content', e.target.value)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                  placeholder="Enter subheading..."
                />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">Font Size</label>
                    <input
                      type="text"
                      value={data.text?.subheading?.[activeDevice]?.fontSize || ''}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.fontSize`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Weight</label>
                    <select
                      value={data.text?.subheading?.[activeDevice]?.fontWeight || '400'}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.fontWeight`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    >
                      {['300', '400', '500', '600', '700'].map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Color</label>
                    <input
                      type="color"
                      value={data.text?.subheading?.[activeDevice]?.color || '#cccccc'}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.color`, e.target.value)}
                      className="w-full h-7 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">X Position ({data.text?.subheading?.[activeDevice]?.posX || 50}%)</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={data.text?.subheading?.[activeDevice]?.posX || 50}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.posX`, parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Y Position ({data.text?.subheading?.[activeDevice]?.posY || 52}%)</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={data.text?.subheading?.[activeDevice]?.posY || 52}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.posY`, parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CTA Tab */}
          {activeTab === 'cta' && isBannerType && (
            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.cta?.enabled || false}
                  onChange={(e) => updateField('cta.enabled', e.target.checked)}
                  className="w-5 h-5"
                />
                <span className="font-bold">Enable CTA Button</span>
              </label>

              {data.cta?.enabled && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-ash-grey">Button Text</label>
                      <input
                        type="text"
                        value={data.cta?.text || ''}
                        onChange={(e) => updateField('cta.text', e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-ash-grey">Link Type</label>
                      <select
                        value={data.cta?.linkType || 'collection'}
                        onChange={(e) => updateField('cta.linkType', e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      >
                        <option value="collection">Collection</option>
                        <option value="product">Product</option>
                        <option value="external">External URL</option>
                      </select>
                    </div>
                  </div>

                  {data.cta?.linkType === 'collection' ? (
                    <div>
                      <label className="text-xs text-ash-grey">Collection</label>
                      <select
                        value={data.cta?.link || ''}
                        onChange={(e) => updateField('cta.link', e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      >
                        <option value="">Select collection...</option>
                        {collections?.map(c => (
                          <option key={c.id || c.name} value={c.slug || c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs text-ash-grey">URL/Link</label>
                      <input
                        type="text"
                        value={data.cta?.link || ''}
                        onChange={(e) => updateField('cta.link', e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                        placeholder={data.cta?.linkType === 'external' ? 'https://...' : '/products/...'}
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-ash-grey">X Position ({data.cta?.[activeDevice]?.posX || 50}%)</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={data.cta?.[activeDevice]?.posX || 50}
                        onChange={(e) => updateField(`cta.${activeDevice}.posX`, parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-ash-grey">Y Position ({data.cta?.[activeDevice]?.posY || 68}%)</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={data.cta?.[activeDevice]?.posY || 68}
                        onChange={(e) => updateField(`cta.${activeDevice}.posY`, parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-ash-grey">Background</label>
                      <input
                        type="color"
                        value={data.cta?.style?.backgroundColor || '#ffffff'}
                        onChange={(e) => updateField('cta.style.backgroundColor', e.target.value)}
                        className="w-full h-8 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-ash-grey">Text Color</label>
                      <input
                        type="color"
                        value={data.cta?.style?.textColor || '#000000'}
                        onChange={(e) => updateField('cta.style.textColor', e.target.value)}
                        className="w-full h-8 cursor-pointer"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Advanced Tab */}
          {activeTab === 'advanced' && (
            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.is_active}
                  onChange={(e) => updateField('is_active', e.target.checked)}
                  className="w-5 h-5"
                />
                <span className="font-bold">Section Active</span>
              </label>
              <div>
                <label className="text-xs text-ash-grey">Priority (lower = higher)</label>
                <input
                  type="number"
                  value={data.priority || 0}
                  onChange={(e) => updateField('priority', parseInt(e.target.value) || 0)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-ash-grey/20 flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-3 text-ash-grey hover:text-bone-white">Cancel</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 bg-bone-white text-dheet-black px-4 py-3 font-bold uppercase disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Section
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="flex-1 flex items-center justify-center p-8 bg-ash-grey/5 overflow-auto">
        <div className="w-full max-w-4xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm text-ash-grey uppercase">Live Preview ({activeDevice})</h3>
          </div>
          <div
            className="relative overflow-hidden"
            style={{
              width: activeDevice === 'mobile' ? '375px' : activeDevice === 'tablet' ? '768px' : '100%',
              height: data.container?.[activeDevice]?.height || '400px',
              minHeight: data.container?.[activeDevice]?.minHeight,
              maxHeight: data.container?.[activeDevice]?.maxHeight,
              backgroundColor: data.container?.backgroundColor,
              margin: '0 auto',
              padding: `${data.spacing?.[activeDevice]?.paddingTop || 0}px ${data.spacing?.[activeDevice]?.paddingRight || 0}px ${data.spacing?.[activeDevice]?.paddingBottom || 0}px ${data.spacing?.[activeDevice]?.paddingLeft || 0}px`
            }}
          >
            {/* Media */}
            {data.media?.[activeDevice]?.url && (
              data.media?.type === 'video' ? (
                <video
                  src={data.media[activeDevice].url}
                  className="absolute inset-0 w-full h-full"
                  style={{
                    objectFit: data.media[activeDevice].objectFit || 'cover',
                    objectPosition: `${data.media[activeDevice].positionX || 50}% ${data.media[activeDevice].positionY || 50}%`
                  }}
                  autoPlay muted loop
                />
              ) : (
                <img
                  src={data.media[activeDevice].url}
                  alt=""
                  className="absolute inset-0 w-full h-full"
                  style={{
                    objectFit: data.media[activeDevice].objectFit || 'cover',
                    objectPosition: `${data.media[activeDevice].positionX || 50}% ${data.media[activeDevice].positionY || 50}%`
                  }}
                />
              )
            )}

            {/* Overlay */}
            {data.overlay?.enabled && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: data.overlay.color,
                  opacity: (data.overlay.opacity || 40) / 100,
                  zIndex: data.overlay.zIndex || 1
                }}
              />
            )}

            {/* Heading */}
            {data.text?.heading?.content && (
              <div
                className="absolute transform -translate-x-1/2 -translate-y-1/2 whitespace-nowrap"
                style={{
                  left: `${data.text.heading[activeDevice]?.posX || 50}%`,
                  top: `${data.text.heading[activeDevice]?.posY || 40}%`,
                  fontSize: data.text.heading[activeDevice]?.fontSize,
                  fontWeight: data.text.heading[activeDevice]?.fontWeight,
                  color: data.text.heading[activeDevice]?.color,
                  textAlign: data.text.heading[activeDevice]?.alignH,
                  zIndex: data.text.heading.zIndex || 2
                }}
              >
                {data.text.heading.content}
              </div>
            )}

            {/* Subheading */}
            {data.text?.subheading?.content && (
              <div
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${data.text.subheading[activeDevice]?.posX || 50}%`,
                  top: `${data.text.subheading[activeDevice]?.posY || 52}%`,
                  fontSize: data.text.subheading[activeDevice]?.fontSize,
                  fontWeight: data.text.subheading[activeDevice]?.fontWeight,
                  color: data.text.subheading[activeDevice]?.color,
                  zIndex: data.text.subheading.zIndex || 2
                }}
              >
                {data.text.subheading.content}
              </div>
            )}

            {/* CTA */}
            {data.cta?.enabled && (
              <button
                className="absolute transform -translate-x-1/2 -translate-y-1/2 font-bold uppercase"
                style={{
                  left: `${data.cta[activeDevice]?.posX || 50}%`,
                  top: `${data.cta[activeDevice]?.posY || 68}%`,
                  backgroundColor: data.cta.style?.backgroundColor,
                  color: data.cta.style?.textColor,
                  padding: `${data.cta[activeDevice]?.paddingY || 16}px ${data.cta[activeDevice]?.paddingX || 32}px`,
                  fontSize: data.cta[activeDevice]?.fontSize,
                  zIndex: data.cta.zIndex || 3
                }}
              >
                {data.cta.text}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============= Section Card Component =============
const SectionCard = ({ section, index, onEdit, onDelete, onToggle, onMoveUp, onMoveDown, isFirst, isLast }) => {
  const sectionType = SECTION_TYPES.find(t => t.value === section.type);
  const Icon = sectionType?.icon || Layers;
  const previewUrl = section.media?.desktop?.url || section.media?.tablet?.url || section.media?.mobile?.url;

  return (
    <div className={`border ${section.is_active ? 'border-ash-grey/30' : 'border-red-500/30 bg-red-500/5'} p-4`}>
      <div className="flex items-start gap-4">
        {/* Drag Handle & Preview */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex flex-col gap-1">
            <button
              onClick={onMoveUp}
              disabled={isFirst}
              className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <GripVertical className="w-4 h-4 text-ash-grey mx-auto" />
            <button
              onClick={onMoveDown}
              disabled={isLast}
              className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview Thumbnail */}
        <div className="w-32 h-20 bg-ash-grey/10 overflow-hidden flex-shrink-0">
          {previewUrl ? (
            section.media?.type === 'video' ? (
              <video src={previewUrl} className="w-full h-full object-cover" muted />
            ) : (
              <img src={previewUrl} alt="" className="w-full h-full object-cover" />
            )
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Icon className="w-8 h-8 text-ash-grey opacity-50" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold truncate">{section.name}</span>
            <span className={`px-2 py-0.5 text-xs uppercase ${section.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {section.is_active ? 'Active' : 'Hidden'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-ash-grey">
            <Icon className="w-3 h-3" />
            <span>{sectionType?.label}</span>
            {section.text?.heading?.content && (
              <span className="truncate max-w-[200px]">• {section.text.heading.content}</span>
            )}
          </div>
          {section.campaign_id && (
            <div className="mt-1 text-xs text-blue-400">Campaign linked</div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggle}
            className={`p-2 ${section.is_active ? 'text-yellow-400 hover:bg-yellow-500/20' : 'text-green-400 hover:bg-green-500/20'}`}
            title={section.is_active ? 'Hide' : 'Show'}
          >
            {section.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button onClick={onEdit} className="p-2 text-ash-grey hover:text-bone-white hover:bg-ash-grey/20" title="Edit">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="p-2 text-red-400 hover:bg-red-500/20" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= Add Section Modal =============
const AddSectionModal = ({ onAdd, onClose }) => (
  <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
    <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-2xl">
      <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
        <h3 className="font-syne font-bold text-lg uppercase">Add Section</h3>
        <button onClick={onClose} className="p-2 hover:bg-ash-grey/20"><X className="w-5 h-5" /></button>
      </div>
      <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-4">
        {SECTION_TYPES.map(type => {
          const Icon = type.icon;
          return (
            <button
              key={type.value}
              onClick={() => onAdd(type.value)}
              className="p-4 border border-ash-grey/20 hover:border-bone-white/50 text-left transition-colors"
            >
              <Icon className="w-8 h-8 mb-2 text-bone-white" />
              <h4 className="font-bold text-sm">{type.label}</h4>
              <p className="text-xs text-ash-grey mt-1">{type.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

// ============= Main Homepage Manager Component =============
const HomepageManager = ({ token }) => {
  const [sections, setSections] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Fetch all data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [sectionsRes, campaignsRes, collectionsRes] = await Promise.all([
        axios.get(`${API}/admin/homepage/sections`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/admin/coupons`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/collections`).catch(() => ({ data: [] }))
      ]);
      setSections(sectionsRes.data || []);
      setCampaigns(campaignsRes.data || []);
      setCollections(collectionsRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Save all sections
  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/homepage/sections`, { sections }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success('Homepage saved! Changes are live.');
    } catch (err) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  // Add new section
  const handleAddSection = (type) => {
    const newSection = getDefaultSection(type);
    newSection.priority = sections.length;
    setSections(prev => [...prev, newSection]);
    setShowAddModal(false);
    setEditingSection(newSection);
  };

  // Save section (from editor)
  const handleSaveSection = async (sectionData) => {
    setSections(prev => {
      const idx = prev.findIndex(s => s.id === sectionData.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = sectionData;
        return updated;
      }
      return [...prev, sectionData];
    });
    setEditingSection(null);
    
    // Auto-save to backend
    try {
      const updatedSections = sections.map(s => s.id === sectionData.id ? sectionData : s);
      if (!sections.find(s => s.id === sectionData.id)) {
        updatedSections.push(sectionData);
      }
      await axios.put(`${API}/admin/homepage/sections`, { sections: updatedSections }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success('Section saved! Changes are live.');
    } catch (err) {
      toast.error('Auto-save failed');
    }
  };

  // Delete section
  const handleDeleteSection = async (sectionId) => {
    if (!window.confirm('Delete this section?')) return;
    const updated = sections.filter(s => s.id !== sectionId);
    setSections(updated);
    
    try {
      await axios.put(`${API}/admin/homepage/sections`, { sections: updated }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success('Section deleted');
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  // Toggle section visibility
  const handleToggleSection = async (section) => {
    const updated = sections.map(s => s.id === section.id ? { ...s, is_active: !s.is_active } : s);
    setSections(updated);
    
    try {
      await axios.put(`${API}/admin/homepage/sections`, { sections: updated }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success(section.is_active ? 'Section hidden' : 'Section shown');
    } catch (err) {
      toast.error('Failed to update');
    }
  };

  // Move section up/down
  const handleMoveSection = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= sections.length) return;
    
    const updated = [...sections];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    updated.forEach((s, i) => s.priority = i);
    setSections(updated);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="homepage-manager">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <Home className="w-6 h-6" /> Homepage Manager
          </h2>
          <p className="text-sm text-ash-grey mt-1">
            Single source of truth • All changes reflect instantly on frontend
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-ash-grey/20 text-bone-white px-4 py-2 text-sm font-bold uppercase hover:bg-ash-grey/30"
          >
            <Plus className="w-4 h-4" /> Add Section
          </button>
          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Publish All
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-green-500/10 border border-green-500/30 p-4">
        <p className="text-sm text-green-400">
          <strong>Dynamic Homepage:</strong> Add, edit, reorder, or delete sections. All changes reflect <strong>instantly</strong> on your live website. 
          Supports banners, videos, collections, product grids, and text sections with full responsive controls.
        </p>
      </div>

      {/* Sections List */}
      {sections.length === 0 ? (
        <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
          <Home className="w-16 h-16 mx-auto mb-4 text-ash-grey opacity-50" />
          <h3 className="font-bold text-lg mb-2">No Sections Yet</h3>
          <p className="text-sm text-ash-grey mb-4">Start building your homepage by adding sections</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase"
          >
            <Plus className="w-4 h-4" /> Add First Section
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sections.sort((a, b) => (a.priority || 0) - (b.priority || 0)).map((section, index) => (
            <SectionCard
              key={section.id}
              section={section}
              index={index}
              onEdit={() => setEditingSection(section)}
              onDelete={() => handleDeleteSection(section.id)}
              onToggle={() => handleToggleSection(section)}
              onMoveUp={() => handleMoveSection(index, -1)}
              onMoveDown={() => handleMoveSection(index, 1)}
              isFirst={index === 0}
              isLast={index === sections.length - 1}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <AddSectionModal onAdd={handleAddSection} onClose={() => setShowAddModal(false)} />
      )}

      {editingSection && (
        <SectionEditor
          section={editingSection}
          campaigns={campaigns}
          collections={collections}
          onSave={handleSaveSection}
          onCancel={() => setEditingSection(null)}
        />
      )}
    </div>
  );
};

export default HomepageManager;
