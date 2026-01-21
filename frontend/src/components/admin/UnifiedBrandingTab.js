/**
 * Unified Branding Tab - SINGLE SOURCE OF TRUTH
 * All branding controls consolidated here:
 * - Logo Upload & Sizing
 * - Favicon Upload
 * - Brand Identity (Name, Tagline)
 * - Social Links
 * - Contact Information
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Upload, Save, RefreshCw, Image as ImageIcon, Monitor, Tablet, Smartphone, 
  Globe, Building2, Phone, Mail, Instagram, Facebook, Twitter, Youtube,
  Palette, Type, Link2, MapPin
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const UnifiedBrandingTab = () => {
  // ============= STATE =============
  const [activeSection, setActiveSection] = useState('identity');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Logo & Favicon
  const [logoSettings, setLogoSettings] = useState({
    logo_url: '',
    header_desktop_width: 120,
    header_tablet_width: 100,
    header_mobile_width: 80,
    footer_width: 100,
    about_page_width: 180,
    alt_text: 'THE DHEET CLUB'
  });
  
  const [faviconSettings, setFaviconSettings] = useState({
    favicon_url: '',
    size: 32
  });

  // Brand Identity
  const [brandIdentity, setBrandIdentity] = useState({
    brand_name: 'THE DHEET CLUB',
    tagline: 'Silent Power',
    support_email: '',
    support_phone: '',
    business_hours: '',
    social_links: {
      instagram: '',
      facebook: '',
      twitter: '',
      youtube: ''
    }
  });

  const logoInputRef = useRef(null);
  const faviconInputRef = useRef(null);

  // ============= FETCH DATA =============
  const fetchAllBrandingData = useCallback(async () => {
    setLoading(true);
    try {
      const [logoRes, faviconRes, brandRes] = await Promise.all([
        axios.get(`${API}/admin/logo-settings`).catch(() => ({ data: {} })),
        axios.get(`${API}/admin/favicon-settings`).catch(() => ({ data: {} })),
        axios.get(`${API}/admin/brand-settings`).catch(() => ({ data: {} }))
      ]);
      
      if (logoRes.data) setLogoSettings(prev => ({ ...prev, ...logoRes.data }));
      if (faviconRes.data) setFaviconSettings(prev => ({ ...prev, ...faviconRes.data }));
      if (brandRes.data) {
        setBrandIdentity(prev => ({
          ...prev,
          brand_name: brandRes.data.brand_name || prev.brand_name,
          tagline: brandRes.data.tagline || prev.tagline,
          support_email: brandRes.data.support_email || '',
          support_phone: brandRes.data.support_phone || '',
          business_hours: brandRes.data.business_hours || '',
          social_links: brandRes.data.social_links || prev.social_links
        }));
      }
    } catch (error) {
      console.error('Failed to fetch branding data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAllBrandingData(); }, [fetchAllBrandingData]);

  // ============= LOGO HANDLERS =============
  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setLogoSettings(prev => ({ ...prev, logo_url: event.target.result }));
      toast.success('Logo uploaded - Click Save to apply');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveLogo = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/logo-settings`, logoSettings);
      toast.success('Logo settings saved');
    } catch (error) {
      toast.error('Failed to save logo settings');
    } finally {
      setSaving(false);
    }
  };

  // ============= FAVICON HANDLERS =============
  const handleFaviconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API}/admin/favicon-upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFaviconSettings(prev => ({ ...prev, favicon_url: response.data.favicon_url }));
      
      // Update browser favicon
      const link = document.querySelector("link[rel*='icon']") || document.createElement('link');
      link.type = 'image/x-icon';
      link.rel = 'shortcut icon';
      link.href = response.data.favicon_url;
      document.head.appendChild(link);
      
      toast.success('Favicon updated');
    } catch (error) {
      toast.error('Failed to upload favicon');
    }
  };

  // ============= BRAND IDENTITY HANDLERS =============
  const handleSaveBrandIdentity = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/brand-settings`, brandIdentity);
      toast.success('Brand identity saved');
    } catch (error) {
      toast.error('Failed to save brand identity');
    } finally {
      setSaving(false);
    }
  };

  // ============= SECTIONS =============
  const sections = [
    { id: 'identity', label: 'Brand Identity', icon: Building2 },
    { id: 'logo', label: 'Logo', icon: ImageIcon },
    { id: 'favicon', label: 'Favicon', icon: Globe },
    { id: 'social', label: 'Social Links', icon: Link2 },
    { id: 'contact', label: 'Contact Info', icon: Phone }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="unified-branding-tab">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <Palette className="w-6 h-6" /> Branding
          </h2>
          <p className="text-sm text-ash-grey mt-1">Single source of truth for all brand assets and identity</p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-ash-grey/20 pb-4">
        {sections.map(section => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold uppercase transition-colors ${
                activeSection === section.id
                  ? 'bg-bone-white text-dheet-black'
                  : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {section.label}
            </button>
          );
        })}
      </div>

      {/* Brand Identity Section */}
      {activeSection === 'identity' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Brand Name</label>
              <input
                type="text"
                value={brandIdentity.brand_name}
                onChange={(e) => setBrandIdentity(prev => ({ ...prev, brand_name: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white text-lg font-bold"
                placeholder="Your Brand Name"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Tagline</label>
              <input
                type="text"
                value={brandIdentity.tagline}
                onChange={(e) => setBrandIdentity(prev => ({ ...prev, tagline: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="Your brand tagline"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Business Hours</label>
            <input
              type="text"
              value={brandIdentity.business_hours}
              onChange={(e) => setBrandIdentity(prev => ({ ...prev, business_hours: e.target.value }))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
              placeholder="e.g., Mon-Sat: 10AM - 7PM"
            />
          </div>

          <button
            onClick={handleSaveBrandIdentity}
            disabled={saving}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Brand Identity
          </button>
        </div>
      )}

      {/* Logo Section */}
      {activeSection === 'logo' && (
        <div className="space-y-6">
          {/* Logo Preview */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
            <h3 className="text-sm font-bold uppercase text-ash-grey mb-4">Current Logo</h3>
            <div className="flex items-center justify-center p-8 bg-dheet-black border border-ash-grey/20">
              {logoSettings.logo_url ? (
                <img src={logoSettings.logo_url} alt="Logo Preview" className="max-h-32 object-contain" />
              ) : (
                <div className="text-center text-ash-grey">
                  <ImageIcon className="w-16 h-16 mx-auto mb-2 opacity-50" />
                  <p>No logo uploaded</p>
                </div>
              )}
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              onClick={() => logoInputRef.current?.click()}
              className="mt-4 flex items-center gap-2 bg-ash-grey/20 text-bone-white px-4 py-2 text-sm font-bold uppercase hover:bg-ash-grey/30"
            >
              <Upload className="w-4 h-4" /> Upload New Logo
            </button>
          </div>

          {/* Logo Sizing */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
            <h3 className="text-sm font-bold uppercase text-ash-grey mb-4">Logo Sizing (px)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                  <Monitor className="w-4 h-4" /> Header Desktop
                </label>
                <input
                  type="number"
                  value={logoSettings.header_desktop_width}
                  onChange={(e) => setLogoSettings(prev => ({ ...prev, header_desktop_width: parseInt(e.target.value) || 120 }))}
                  className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                  <Tablet className="w-4 h-4" /> Header Tablet
                </label>
                <input
                  type="number"
                  value={logoSettings.header_tablet_width}
                  onChange={(e) => setLogoSettings(prev => ({ ...prev, header_tablet_width: parseInt(e.target.value) || 100 }))}
                  className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                  <Smartphone className="w-4 h-4" /> Header Mobile
                </label>
                <input
                  type="number"
                  value={logoSettings.header_mobile_width}
                  onChange={(e) => setLogoSettings(prev => ({ ...prev, header_mobile_width: parseInt(e.target.value) || 80 }))}
                  className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              <div>
                <label className="text-xs text-ash-grey uppercase mb-2 block">Footer Width</label>
                <input
                  type="number"
                  value={logoSettings.footer_width}
                  onChange={(e) => setLogoSettings(prev => ({ ...prev, footer_width: parseInt(e.target.value) || 100 }))}
                  className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
                />
              </div>
              <div>
                <label className="text-xs text-ash-grey uppercase mb-2 block">Alt Text</label>
                <input
                  type="text"
                  value={logoSettings.alt_text}
                  onChange={(e) => setLogoSettings(prev => ({ ...prev, alt_text: e.target.value }))}
                  className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
                />
              </div>
            </div>
          </div>

          <button
            onClick={handleSaveLogo}
            disabled={saving}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Logo Settings
          </button>
        </div>
      )}

      {/* Favicon Section */}
      {activeSection === 'favicon' && (
        <div className="space-y-6">
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
            <h3 className="text-sm font-bold uppercase text-ash-grey mb-4">Current Favicon</h3>
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 bg-dheet-black border border-ash-grey/20 flex items-center justify-center">
                {faviconSettings.favicon_url ? (
                  <img src={faviconSettings.favicon_url} alt="Favicon" className="w-16 h-16 object-contain" />
                ) : (
                  <Globe className="w-12 h-12 text-ash-grey opacity-50" />
                )}
              </div>
              <div>
                <p className="text-sm text-ash-grey mb-2">Recommended: 32x32 or 64x64 PNG</p>
                <input
                  ref={faviconInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFaviconUpload}
                  className="hidden"
                />
                <button
                  onClick={() => faviconInputRef.current?.click()}
                  className="flex items-center gap-2 bg-ash-grey/20 text-bone-white px-4 py-2 text-sm font-bold uppercase hover:bg-ash-grey/30"
                >
                  <Upload className="w-4 h-4" /> Upload Favicon
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Social Links Section */}
      {activeSection === 'social' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                <Instagram className="w-4 h-4" /> Instagram
              </label>
              <input
                type="text"
                value={brandIdentity.social_links?.instagram || ''}
                onChange={(e) => setBrandIdentity(prev => ({
                  ...prev,
                  social_links: { ...prev.social_links, instagram: e.target.value }
                }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="@yourhandle or full URL"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                <Facebook className="w-4 h-4" /> Facebook
              </label>
              <input
                type="text"
                value={brandIdentity.social_links?.facebook || ''}
                onChange={(e) => setBrandIdentity(prev => ({
                  ...prev,
                  social_links: { ...prev.social_links, facebook: e.target.value }
                }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="Facebook page URL"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                <Twitter className="w-4 h-4" /> Twitter/X
              </label>
              <input
                type="text"
                value={brandIdentity.social_links?.twitter || ''}
                onChange={(e) => setBrandIdentity(prev => ({
                  ...prev,
                  social_links: { ...prev.social_links, twitter: e.target.value }
                }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="@yourhandle"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                <Youtube className="w-4 h-4" /> YouTube
              </label>
              <input
                type="text"
                value={brandIdentity.social_links?.youtube || ''}
                onChange={(e) => setBrandIdentity(prev => ({
                  ...prev,
                  social_links: { ...prev.social_links, youtube: e.target.value }
                }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="YouTube channel URL"
              />
            </div>
          </div>

          <button
            onClick={handleSaveBrandIdentity}
            disabled={saving}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Social Links
          </button>
        </div>
      )}

      {/* Contact Info Section */}
      {activeSection === 'contact' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                <Mail className="w-4 h-4" /> Support Email
              </label>
              <input
                type="email"
                value={brandIdentity.support_email}
                onChange={(e) => setBrandIdentity(prev => ({ ...prev, support_email: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="support@yourbrand.com"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-xs text-ash-grey uppercase mb-2">
                <Phone className="w-4 h-4" /> Support Phone
              </label>
              <input
                type="tel"
                value={brandIdentity.support_phone}
                onChange={(e) => setBrandIdentity(prev => ({ ...prev, support_phone: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <button
            onClick={handleSaveBrandIdentity}
            disabled={saving}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Contact Info
          </button>
        </div>
      )}
    </div>
  );
};

export default UnifiedBrandingTab;
