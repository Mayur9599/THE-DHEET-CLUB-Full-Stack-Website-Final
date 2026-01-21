/**
 * BANNER MANAGER - SINGLE SOURCE OF TRUTH
 * =========================================
 * All banners (homepage, campaign, page-level) are created and managed ONLY here.
 * Other modules (CMS, Homepage, Campaigns) can only ASSIGN existing banners.
 * 
 * Features:
 * - Direct image/video uploads (JPG, PNG, WEBP, SVG, MP4, WEBM)
 * - Full size control (width, height, min/max)
 * - Padding & margin control (all sides)
 * - Responsive settings (desktop, tablet, mobile)
 * - Text & CTA positioning (X/Y axis)
 * - Overlay, layering (z-index), device visibility
 * - Banner categories for organization
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ImageIcon, Plus, Trash2, Edit2, Eye, EyeOff, Upload, X, Save,
  Monitor, Tablet, Smartphone, Layers, Type, Link2, Settings,
  RefreshCw, Copy, Search, Filter, Grid, List, ChevronDown,
  Move, Maximize2, AlignLeft, AlignCenter, AlignRight, Video
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Supported file types
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
const SUPPORTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

// Banner categories
const BANNER_CATEGORIES = [
  { value: 'homepage', label: 'Homepage Banners' },
  { value: 'campaign', label: 'Campaign Banners' },
  { value: 'page', label: 'Page Banners' },
  { value: 'popup', label: 'Popup Banners' },
  { value: 'other', label: 'Other' }
];

// Default banner structure
const getDefaultBanner = () => ({
  name: 'New Banner',
  category: 'homepage',
  is_active: true,
  priority: 0,
  
  // Container settings
  container: {
    desktop: { width: '100%', height: '80vh', minHeight: '400px', maxHeight: '800px' },
    tablet: { width: '100%', height: '70vh', minHeight: '350px', maxHeight: '600px' },
    mobile: { width: '100%', height: '60vh', minHeight: '300px', maxHeight: '500px' },
    backgroundColor: '#1a1a1a'
  },
  
  // Padding & Margin (all sides)
  spacing: {
    desktop: { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 },
    tablet: { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 },
    mobile: { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 }
  },
  
  // Media (image/video)
  media: {
    type: 'image', // image or video
    desktop: { url: '', objectFit: 'cover', focalX: 50, focalY: 50 },
    tablet: { url: '', objectFit: 'cover', focalX: 50, focalY: 50 },
    mobile: { url: '', objectFit: 'cover', focalX: 50, focalY: 50 },
    videoSettings: { autoplay: true, muted: true, loop: true, posterUrl: '' },
    lazyLoad: true
  },
  
  // Overlay
  overlay: {
    enabled: false,
    color: 'rgba(0,0,0,0.4)',
    zIndex: 1
  },
  
  // Text elements
  text: {
    heading: {
      content: '',
      desktop: { fontSize: '48px', fontWeight: '700', color: '#ffffff', x: 50, y: 50, textAlign: 'center' },
      tablet: { fontSize: '36px', fontWeight: '700', color: '#ffffff', x: 50, y: 50, textAlign: 'center' },
      mobile: { fontSize: '28px', fontWeight: '700', color: '#ffffff', x: 50, y: 50, textAlign: 'center' },
      zIndex: 2,
      visible: { desktop: true, tablet: true, mobile: true }
    },
    subheading: {
      content: '',
      desktop: { fontSize: '18px', fontWeight: '400', color: '#cccccc', x: 50, y: 60, textAlign: 'center' },
      tablet: { fontSize: '16px', fontWeight: '400', color: '#cccccc', x: 50, y: 60, textAlign: 'center' },
      mobile: { fontSize: '14px', fontWeight: '400', color: '#cccccc', x: 50, y: 60, textAlign: 'center' },
      zIndex: 2,
      visible: { desktop: true, tablet: true, mobile: true }
    }
  },
  
  // CTA Button
  cta: {
    enabled: false,
    text: 'Shop Now',
    url: '',
    urlType: 'internal', // internal, external, collection, product
    desktop: { x: 50, y: 75, fontSize: '14px', paddingX: '32px', paddingY: '16px' },
    tablet: { x: 50, y: 75, fontSize: '14px', paddingX: '28px', paddingY: '14px' },
    mobile: { x: 50, y: 75, fontSize: '12px', paddingX: '24px', paddingY: '12px' },
    style: {
      backgroundColor: '#ffffff',
      textColor: '#000000',
      hoverBackgroundColor: '#f0f0f0',
      hoverTextColor: '#000000',
      borderRadius: '0px'
    },
    zIndex: 3,
    visible: { desktop: true, tablet: true, mobile: true }
  },
  
  // Device visibility
  visibility: {
    desktop: true,
    tablet: true,
    mobile: true
  }
});

// ============= Media Upload Component =============
const MediaUploader = ({ currentUrl, mediaType, device, onUpload, onRemove }) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(currentUrl);

  useEffect(() => { setPreview(currentUrl); }, [currentUrl]);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isImage = SUPPORTED_IMAGE_TYPES.includes(file.type);
    const isVideo = SUPPORTED_VIDEO_TYPES.includes(file.type);

    if (!isImage && !isVideo) {
      toast.error('Unsupported file type. Use JPG, PNG, WEBP, SVG, MP4, or WEBM');
      return;
    }

    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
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
      const res = await axios.post(`${API}/admin/banner-media/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const url = res.data.url.startsWith('http') ? res.data.url : `${API.replace('/api', '')}${res.data.url}`;
      setPreview(url);
      onUpload(url, isVideo ? 'video' : 'image');
      toast.success('Media uploaded');
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative aspect-video bg-ash-grey/10 border border-ash-grey/20 overflow-hidden">
        {preview ? (
          mediaType === 'video' ? (
            <video src={preview} className="w-full h-full object-cover" muted autoPlay loop />
          ) : (
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-ash-grey">
            <ImageIcon className="w-12 h-12 opacity-50" />
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 animate-spin text-white" />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <input ref={inputRef} type="file" accept="image/*,video/mp4,video/webm" onChange={handleFileSelect} className="hidden" />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex-1 flex items-center justify-center gap-2 bg-ash-grey/20 text-bone-white px-3 py-2 text-xs font-bold uppercase hover:bg-ash-grey/30 disabled:opacity-50"
        >
          <Upload className="w-4 h-4" /> {preview ? 'Replace' : 'Upload'}
        </button>
        {preview && (
          <button onClick={onRemove} className="px-3 py-2 text-red-400 hover:bg-red-500/20">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ============= Spacing Control Component =============
const SpacingControl = ({ label, value, onChange }) => {
  const sides = ['Top', 'Right', 'Bottom', 'Left'];
  
  return (
    <div className="space-y-2">
      <label className="text-xs text-ash-grey uppercase">{label}</label>
      <div className="grid grid-cols-4 gap-2">
        {sides.map(side => (
          <div key={side}>
            <span className="text-[10px] text-ash-grey block mb-1">{side}</span>
            <input
              type="number"
              value={value[`${label.toLowerCase()}${side}`] || 0}
              onChange={(e) => onChange(`${label.toLowerCase()}${side}`, parseInt(e.target.value) || 0)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

// ============= Position Control Component =============
const PositionControl = ({ x, y, onChangeX, onChangeY, label }) => (
  <div className="space-y-2">
    <label className="text-xs text-ash-grey uppercase">{label} Position</label>
    <div className="grid grid-cols-2 gap-2">
      <div>
        <span className="text-[10px] text-ash-grey">X (%)</span>
        <input
          type="range"
          min="0"
          max="100"
          value={x}
          onChange={(e) => onChangeX(parseInt(e.target.value))}
          className="w-full"
        />
        <span className="text-xs text-center block">{x}%</span>
      </div>
      <div>
        <span className="text-[10px] text-ash-grey">Y (%)</span>
        <input
          type="range"
          min="0"
          max="100"
          value={y}
          onChange={(e) => onChangeY(parseInt(e.target.value))}
          className="w-full"
        />
        <span className="text-xs text-center block">{y}%</span>
      </div>
    </div>
  </div>
);

// ============= Banner Editor Component =============
const BannerEditor = ({ banner, onSave, onCancel }) => {
  const [data, setData] = useState(banner || getDefaultBanner());
  const [activeDevice, setActiveDevice] = useState('desktop');
  const [activeTab, setActiveTab] = useState('container');
  const [saving, setSaving] = useState(false);

  const updateField = (path, value) => {
    setData(prev => {
      const newData = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let obj = newData;
      for (let i = 0; i < keys.length - 1; i++) {
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      return newData;
    });
  };

  const handleSave = async () => {
    if (!data.name.trim()) {
      toast.error('Banner name is required');
      return;
    }
    setSaving(true);
    try {
      await onSave(data);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'container', label: 'Container', icon: Maximize2 },
    { id: 'media', label: 'Media', icon: ImageIcon },
    { id: 'spacing', label: 'Spacing', icon: Move },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'cta', label: 'CTA', icon: Link2 },
    { id: 'overlay', label: 'Overlay', icon: Layers },
    { id: 'visibility', label: 'Visibility', icon: Eye }
  ];

  const devices = [
    { id: 'desktop', icon: Monitor, label: 'Desktop' },
    { id: 'tablet', icon: Tablet, label: 'Tablet' },
    { id: 'mobile', icon: Smartphone, label: 'Mobile' }
  ];

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex">
      {/* Editor Panel */}
      <div className="w-[480px] bg-dheet-black border-r border-ash-grey/20 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-ash-grey/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-syne font-bold text-lg uppercase">
              {banner?.id ? 'Edit Banner' : 'Create Banner'}
            </h2>
            <button onClick={onCancel} className="p-2 hover:bg-ash-grey/20"><X className="w-5 h-5" /></button>
          </div>
          
          {/* Banner Name & Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Name *</label>
              <input
                type="text"
                value={data.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Category</label>
              <select
                value={data.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              >
                {BANNER_CATEGORIES.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Device Selector */}
        <div className="flex border-b border-ash-grey/20">
          {devices.map(device => {
            const Icon = device.icon;
            return (
              <button
                key={device.id}
                onClick={() => setActiveDevice(device.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase ${
                  activeDevice === device.id ? 'bg-bone-white text-dheet-black' : 'text-ash-grey hover:text-bone-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {device.label}
              </button>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 p-2 border-b border-ash-grey/20">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold uppercase ${
                  activeTab === tab.id ? 'bg-ash-grey/30 text-bone-white' : 'text-ash-grey hover:text-bone-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Container Tab */}
          {activeTab === 'container' && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm uppercase text-ash-grey">Container Size ({activeDevice})</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-ash-grey">Width</label>
                  <input
                    type="text"
                    value={data.container[activeDevice].width}
                    onChange={(e) => updateField(`container.${activeDevice}.width`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                    placeholder="100% or 1200px"
                  />
                </div>
                <div>
                  <label className="text-xs text-ash-grey">Height</label>
                  <input
                    type="text"
                    value={data.container[activeDevice].height}
                    onChange={(e) => updateField(`container.${activeDevice}.height`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                    placeholder="80vh or 600px"
                  />
                </div>
                <div>
                  <label className="text-xs text-ash-grey">Min Height</label>
                  <input
                    type="text"
                    value={data.container[activeDevice].minHeight}
                    onChange={(e) => updateField(`container.${activeDevice}.minHeight`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-ash-grey">Max Height</label>
                  <input
                    type="text"
                    value={data.container[activeDevice].maxHeight}
                    onChange={(e) => updateField(`container.${activeDevice}.maxHeight`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-ash-grey">Background Color</label>
                <input
                  type="color"
                  value={data.container.backgroundColor}
                  onChange={(e) => updateField('container.backgroundColor', e.target.value)}
                  className="w-full h-10 bg-ash-grey/10 border border-ash-grey/20 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Media Tab */}
          {activeTab === 'media' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={() => updateField('media.type', 'image')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold uppercase ${
                    data.media.type === 'image' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/20 text-ash-grey'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" /> Image
                </button>
                <button
                  onClick={() => updateField('media.type', 'video')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold uppercase ${
                    data.media.type === 'video' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/20 text-ash-grey'
                  }`}
                >
                  <Video className="w-4 h-4" /> Video
                </button>
              </div>

              <h4 className="font-bold text-sm uppercase text-ash-grey">{activeDevice} Media</h4>
              <MediaUploader
                currentUrl={data.media[activeDevice].url}
                mediaType={data.media.type}
                device={activeDevice}
                onUpload={(url, type) => {
                  updateField(`media.${activeDevice}.url`, url);
                  if (type) updateField('media.type', type);
                }}
                onRemove={() => updateField(`media.${activeDevice}.url`, '')}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-ash-grey">Object Fit</label>
                  <select
                    value={data.media[activeDevice].objectFit}
                    onChange={(e) => updateField(`media.${activeDevice}.objectFit`, e.target.value)}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                    <option value="fill">Fill</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-xs text-ash-grey mt-6">
                    <input
                      type="checkbox"
                      checked={data.media.lazyLoad}
                      onChange={(e) => updateField('media.lazyLoad', e.target.checked)}
                      className="w-4 h-4"
                    />
                    Lazy Load
                  </label>
                </div>
              </div>

              <PositionControl
                x={data.media[activeDevice].focalX}
                y={data.media[activeDevice].focalY}
                onChangeX={(v) => updateField(`media.${activeDevice}.focalX`, v)}
                onChangeY={(v) => updateField(`media.${activeDevice}.focalY`, v)}
                label="Focal Point"
              />

              {data.media.type === 'video' && (
                <div className="space-y-3 border-t border-ash-grey/20 pt-4">
                  <h5 className="text-xs text-ash-grey uppercase">Video Settings</h5>
                  <div className="flex flex-wrap gap-4">
                    {['autoplay', 'muted', 'loop'].map(opt => (
                      <label key={opt} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={data.media.videoSettings[opt]}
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

          {/* Spacing Tab */}
          {activeTab === 'spacing' && (
            <div className="space-y-6">
              <h4 className="font-bold text-sm uppercase text-ash-grey">Spacing ({activeDevice})</h4>
              <SpacingControl
                label="Padding"
                value={data.spacing[activeDevice]}
                onChange={(key, val) => updateField(`spacing.${activeDevice}.${key}`, val)}
              />
              <SpacingControl
                label="Margin"
                value={data.spacing[activeDevice]}
                onChange={(key, val) => updateField(`spacing.${activeDevice}.${key}`, val)}
              />
            </div>
          )}

          {/* Text Tab */}
          {activeTab === 'text' && (
            <div className="space-y-6">
              {/* Heading */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm uppercase text-ash-grey">Heading</h4>
                <input
                  type="text"
                  value={data.text.heading.content}
                  onChange={(e) => updateField('text.heading.content', e.target.value)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                  placeholder="Enter heading text"
                />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">Font Size</label>
                    <input
                      type="text"
                      value={data.text.heading[activeDevice].fontSize}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.fontSize`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Weight</label>
                    <select
                      value={data.text.heading[activeDevice].fontWeight}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.fontWeight`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    >
                      {['300', '400', '500', '600', '700', '800'].map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Color</label>
                    <input
                      type="color"
                      value={data.text.heading[activeDevice].color}
                      onChange={(e) => updateField(`text.heading.${activeDevice}.color`, e.target.value)}
                      className="w-full h-7 bg-ash-grey/10 border border-ash-grey/20 cursor-pointer"
                    />
                  </div>
                </div>
                <PositionControl
                  x={data.text.heading[activeDevice].x}
                  y={data.text.heading[activeDevice].y}
                  onChangeX={(v) => updateField(`text.heading.${activeDevice}.x`, v)}
                  onChangeY={(v) => updateField(`text.heading.${activeDevice}.y`, v)}
                  label="Heading"
                />
                <div>
                  <label className="text-xs text-ash-grey">Z-Index</label>
                  <input
                    type="number"
                    value={data.text.heading.zIndex}
                    onChange={(e) => updateField('text.heading.zIndex', parseInt(e.target.value))}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                  />
                </div>
              </div>

              {/* Subheading */}
              <div className="space-y-3 border-t border-ash-grey/20 pt-4">
                <h4 className="font-bold text-sm uppercase text-ash-grey">Subheading</h4>
                <input
                  type="text"
                  value={data.text.subheading.content}
                  onChange={(e) => updateField('text.subheading.content', e.target.value)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                  placeholder="Enter subheading text"
                />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-ash-grey">Font Size</label>
                    <input
                      type="text"
                      value={data.text.subheading[activeDevice].fontSize}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.fontSize`, e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Weight</label>
                    <select
                      value={data.text.subheading[activeDevice].fontWeight}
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
                      value={data.text.subheading[activeDevice].color}
                      onChange={(e) => updateField(`text.subheading.${activeDevice}.color`, e.target.value)}
                      className="w-full h-7 bg-ash-grey/10 border border-ash-grey/20 cursor-pointer"
                    />
                  </div>
                </div>
                <PositionControl
                  x={data.text.subheading[activeDevice].x}
                  y={data.text.subheading[activeDevice].y}
                  onChangeX={(v) => updateField(`text.subheading.${activeDevice}.x`, v)}
                  onChangeY={(v) => updateField(`text.subheading.${activeDevice}.y`, v)}
                  label="Subheading"
                />
              </div>
            </div>
          )}

          {/* CTA Tab */}
          {activeTab === 'cta' && (
            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.cta.enabled}
                  onChange={(e) => updateField('cta.enabled', e.target.checked)}
                  className="w-5 h-5"
                />
                <span className="font-bold">Enable CTA Button</span>
              </label>

              {data.cta.enabled && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-ash-grey">Button Text</label>
                      <input
                        type="text"
                        value={data.cta.text}
                        onChange={(e) => updateField('cta.text', e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-ash-grey">URL Type</label>
                      <select
                        value={data.cta.urlType}
                        onChange={(e) => updateField('cta.urlType', e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      >
                        <option value="internal">Internal Page</option>
                        <option value="external">External URL</option>
                        <option value="collection">Collection</option>
                        <option value="product">Product</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">URL</label>
                    <input
                      type="text"
                      value={data.cta.url}
                      onChange={(e) => updateField('cta.url', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      placeholder={data.cta.urlType === 'external' ? 'https://...' : '/collections/summer'}
                    />
                  </div>

                  <PositionControl
                    x={data.cta[activeDevice].x}
                    y={data.cta[activeDevice].y}
                    onChangeX={(v) => updateField(`cta.${activeDevice}.x`, v)}
                    onChangeY={(v) => updateField(`cta.${activeDevice}.y`, v)}
                    label="Button"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-ash-grey">Background</label>
                      <input
                        type="color"
                        value={data.cta.style.backgroundColor}
                        onChange={(e) => updateField('cta.style.backgroundColor', e.target.value)}
                        className="w-full h-8 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-ash-grey">Text Color</label>
                      <input
                        type="color"
                        value={data.cta.style.textColor}
                        onChange={(e) => updateField('cta.style.textColor', e.target.value)}
                        className="w-full h-8 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-ash-grey">Z-Index</label>
                    <input
                      type="number"
                      value={data.cta.zIndex}
                      onChange={(e) => updateField('cta.zIndex', parseInt(e.target.value))}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Overlay Tab */}
          {activeTab === 'overlay' && (
            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.overlay.enabled}
                  onChange={(e) => updateField('overlay.enabled', e.target.checked)}
                  className="w-5 h-5"
                />
                <span className="font-bold">Enable Overlay</span>
              </label>

              {data.overlay.enabled && (
                <>
                  <div>
                    <label className="text-xs text-ash-grey">Overlay Color (RGBA)</label>
                    <input
                      type="text"
                      value={data.overlay.color}
                      onChange={(e) => updateField('overlay.color', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                      placeholder="rgba(0,0,0,0.5)"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-ash-grey">Z-Index</label>
                    <input
                      type="number"
                      value={data.overlay.zIndex}
                      onChange={(e) => updateField('overlay.zIndex', parseInt(e.target.value))}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs text-bone-white"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Visibility Tab */}
          {activeTab === 'visibility' && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm uppercase text-ash-grey">Device Visibility</h4>
              {['desktop', 'tablet', 'mobile'].map(device => (
                <label key={device} className="flex items-center gap-3 p-3 bg-ash-grey/10 border border-ash-grey/20">
                  <input
                    type="checkbox"
                    checked={data.visibility[device]}
                    onChange={(e) => updateField(`visibility.${device}`, e.target.checked)}
                    className="w-5 h-5"
                  />
                  <span className="capitalize">{device}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-ash-grey/20 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-3 text-ash-grey hover:text-bone-white"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 bg-bone-white text-dheet-black px-4 py-3 font-bold uppercase disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {banner?.id ? 'Update' : 'Create'}
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="flex-1 flex items-center justify-center p-8 bg-ash-grey/5">
        <div className="w-full max-w-4xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm text-ash-grey uppercase">Live Preview ({activeDevice})</h3>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={data.is_active}
                onChange={(e) => updateField('is_active', e.target.checked)}
                className="w-4 h-4"
              />
              Active
            </label>
          </div>
          <div
            className="relative overflow-hidden"
            style={{
              width: activeDevice === 'mobile' ? '375px' : activeDevice === 'tablet' ? '768px' : '100%',
              height: data.container[activeDevice].height,
              minHeight: data.container[activeDevice].minHeight,
              maxHeight: data.container[activeDevice].maxHeight,
              backgroundColor: data.container.backgroundColor,
              margin: '0 auto'
            }}
          >
            {/* Media */}
            {data.media[activeDevice].url && (
              data.media.type === 'video' ? (
                <video
                  src={data.media[activeDevice].url}
                  className="absolute inset-0 w-full h-full"
                  style={{
                    objectFit: data.media[activeDevice].objectFit,
                    objectPosition: `${data.media[activeDevice].focalX}% ${data.media[activeDevice].focalY}%`
                  }}
                  autoPlay={data.media.videoSettings.autoplay}
                  muted={data.media.videoSettings.muted}
                  loop={data.media.videoSettings.loop}
                />
              ) : (
                <img
                  src={data.media[activeDevice].url}
                  alt=""
                  className="absolute inset-0 w-full h-full"
                  style={{
                    objectFit: data.media[activeDevice].objectFit,
                    objectPosition: `${data.media[activeDevice].focalX}% ${data.media[activeDevice].focalY}%`
                  }}
                />
              )
            )}

            {/* Overlay */}
            {data.overlay.enabled && (
              <div
                className="absolute inset-0"
                style={{ backgroundColor: data.overlay.color, zIndex: data.overlay.zIndex }}
              />
            )}

            {/* Heading */}
            {data.text.heading.content && data.text.heading.visible[activeDevice] && (
              <div
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${data.text.heading[activeDevice].x}%`,
                  top: `${data.text.heading[activeDevice].y}%`,
                  fontSize: data.text.heading[activeDevice].fontSize,
                  fontWeight: data.text.heading[activeDevice].fontWeight,
                  color: data.text.heading[activeDevice].color,
                  zIndex: data.text.heading.zIndex,
                  textAlign: data.text.heading[activeDevice].textAlign
                }}
              >
                {data.text.heading.content}
              </div>
            )}

            {/* Subheading */}
            {data.text.subheading.content && data.text.subheading.visible[activeDevice] && (
              <div
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${data.text.subheading[activeDevice].x}%`,
                  top: `${data.text.subheading[activeDevice].y}%`,
                  fontSize: data.text.subheading[activeDevice].fontSize,
                  fontWeight: data.text.subheading[activeDevice].fontWeight,
                  color: data.text.subheading[activeDevice].color,
                  zIndex: data.text.subheading.zIndex
                }}
              >
                {data.text.subheading.content}
              </div>
            )}

            {/* CTA */}
            {data.cta.enabled && data.cta.visible[activeDevice] && (
              <button
                className="absolute transform -translate-x-1/2 -translate-y-1/2 font-bold uppercase"
                style={{
                  left: `${data.cta[activeDevice].x}%`,
                  top: `${data.cta[activeDevice].y}%`,
                  backgroundColor: data.cta.style.backgroundColor,
                  color: data.cta.style.textColor,
                  padding: `${data.cta[activeDevice].paddingY} ${data.cta[activeDevice].paddingX}`,
                  fontSize: data.cta[activeDevice].fontSize,
                  borderRadius: data.cta.style.borderRadius,
                  zIndex: data.cta.zIndex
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

// ============= Banner Card Component =============
const BannerCard = ({ banner, onEdit, onDelete, onDuplicate, onToggleActive }) => {
  const previewUrl = banner.media?.desktop?.url || banner.media?.tablet?.url || banner.media?.mobile?.url;
  
  return (
    <div className="border border-ash-grey/20 bg-ash-grey/5 overflow-hidden group hover:border-bone-white/30 transition-colors">
      {/* Preview */}
      <div className="aspect-video bg-dheet-black relative overflow-hidden">
        {previewUrl ? (
          banner.media?.type === 'video' ? (
            <video src={previewUrl} className="w-full h-full object-cover" muted />
          ) : (
            <img src={previewUrl} alt={banner.name} className="w-full h-full object-cover" />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-ash-grey">
            <ImageIcon className="w-12 h-12 opacity-50" />
          </div>
        )}
        
        {/* Status Badge */}
        <div className="absolute top-2 right-2">
          <span className={`px-2 py-1 text-xs font-bold uppercase ${
            banner.is_active ? 'bg-green-500/80 text-white' : 'bg-red-500/80 text-white'
          }`}>
            {banner.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>

        {/* Category Badge */}
        <div className="absolute top-2 left-2">
          <span className="px-2 py-1 text-xs font-bold uppercase bg-black/60 text-white">
            {banner.category || 'Other'}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h4 className="font-bold truncate">{banner.name}</h4>
        <p className="text-xs text-ash-grey mt-1">
          {banner.text?.heading?.content || 'No heading'}
        </p>
      </div>

      {/* Actions */}
      <div className="px-4 pb-4 flex items-center gap-2">
        <button
          onClick={() => onToggleActive(banner)}
          className={`p-2 ${banner.is_active ? 'text-yellow-400 hover:bg-yellow-500/20' : 'text-green-400 hover:bg-green-500/20'}`}
          title={banner.is_active ? 'Deactivate' : 'Activate'}
        >
          {banner.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <button
          onClick={() => onEdit(banner)}
          className="p-2 text-ash-grey hover:text-bone-white hover:bg-ash-grey/20"
          title="Edit"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDuplicate(banner)}
          className="p-2 text-ash-grey hover:text-bone-white hover:bg-ash-grey/20"
          title="Duplicate"
        >
          <Copy className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(banner.id)}
          className="p-2 text-red-400 hover:bg-red-500/20"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// ============= Main Banner Manager Component =============
const BannerManager = ({ token }) => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingBanner, setEditingBanner] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  const fetchBanners = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/admin/banners`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setBanners(res.data || []);
    } catch (err) {
      console.error('Failed to fetch banners:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  const handleSave = async (bannerData) => {
    try {
      if (editingBanner?.id) {
        await axios.put(`${API}/admin/banners/${editingBanner.id}`, bannerData, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        toast.success('Banner updated');
      } else {
        await axios.post(`${API}/admin/banners`, bannerData, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        toast.success('Banner created');
      }
      setShowEditor(false);
      setEditingBanner(null);
      fetchBanners();
    } catch (err) {
      toast.error('Failed to save banner');
    }
  };

  const handleDelete = async (bannerId) => {
    if (!window.confirm('Delete this banner? It will be removed from all assigned locations.')) return;
    try {
      await axios.delete(`${API}/admin/banners/${bannerId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success('Banner deleted');
      fetchBanners();
    } catch (err) {
      toast.error('Failed to delete banner');
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      await axios.put(`${API}/admin/banners/${banner.id}`, { ...banner, is_active: !banner.is_active }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success(banner.is_active ? 'Banner deactivated' : 'Banner activated');
      fetchBanners();
    } catch (err) {
      toast.error('Failed to update banner');
    }
  };

  const handleDuplicate = (banner) => {
    const duplicated = { ...JSON.parse(JSON.stringify(banner)), id: undefined, name: `${banner.name} (Copy)` };
    setEditingBanner(duplicated);
    setShowEditor(true);
  };

  const filteredBanners = banners.filter(b => {
    if (filter !== 'all' && b.category !== filter) return false;
    if (search && !b.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: banners.length,
    active: banners.filter(b => b.is_active).length,
    homepage: banners.filter(b => b.category === 'homepage').length,
    campaign: banners.filter(b => b.category === 'campaign').length
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="banner-manager">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <ImageIcon className="w-6 h-6" /> Banner Manager
          </h2>
          <p className="text-sm text-ash-grey mt-1">Single source of truth for all banners</p>
        </div>
        <button
          onClick={() => { setEditingBanner(null); setShowEditor(true); }}
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige"
        >
          <Plus className="w-4 h-4" /> Create Banner
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase">Total Banners</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 p-4">
          <p className="text-xs text-green-400 uppercase">Active</p>
          <p className="text-2xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 p-4">
          <p className="text-xs text-blue-400 uppercase">Homepage</p>
          <p className="text-2xl font-bold text-blue-400">{stats.homepage}</p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 p-4">
          <p className="text-xs text-purple-400 uppercase">Campaigns</p>
          <p className="text-2xl font-bold text-purple-400">{stats.campaign}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-3 py-2 text-sm text-bone-white"
            placeholder="Search banners..."
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-bold uppercase ${
              filter === 'all' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
            }`}
          >
            All
          </button>
          {BANNER_CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setFilter(cat.value)}
              className={`px-3 py-1.5 text-xs font-bold uppercase ${
                filter === cat.value ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
              }`}
            >
              {cat.label.replace(' Banners', '')}
            </button>
          ))}
        </div>
        <div className="flex gap-1 ml-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 ${viewMode === 'grid' ? 'bg-ash-grey/30' : 'hover:bg-ash-grey/20'}`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 ${viewMode === 'list' ? 'bg-ash-grey/30' : 'hover:bg-ash-grey/20'}`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Banner Grid */}
      {filteredBanners.length === 0 ? (
        <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
          <ImageIcon className="w-16 h-16 mx-auto mb-4 text-ash-grey opacity-50" />
          <h3 className="font-bold text-lg mb-2">No Banners Found</h3>
          <p className="text-sm text-ash-grey mb-4">Create your first banner to get started</p>
          <button
            onClick={() => { setEditingBanner(null); setShowEditor(true); }}
            className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase"
          >
            <Plus className="w-4 h-4" /> Create Banner
          </button>
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}>
          {filteredBanners.map(banner => (
            <BannerCard
              key={banner.id}
              banner={banner}
              onEdit={(b) => { setEditingBanner(b); setShowEditor(true); }}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
              onToggleActive={handleToggleActive}
            />
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showEditor && (
        <BannerEditor
          banner={editingBanner}
          onSave={handleSave}
          onCancel={() => { setShowEditor(false); setEditingBanner(null); }}
        />
      )}
    </div>
  );
};

export default BannerManager;
