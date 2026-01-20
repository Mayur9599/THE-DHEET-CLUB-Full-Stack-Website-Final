import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Upload, Save, RefreshCw, Image as ImageIcon, Monitor, Tablet, Smartphone, Globe } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BrandingTab = () => {
  // Completely separate state for Logo and Favicon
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

  const [loading, setLoading] = useState(true);
  const [savingLogo, setSavingLogo] = useState(false);
  const [savingFavicon, setSavingFavicon] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  
  const logoInputRef = useRef(null);
  const faviconInputRef = useRef(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const [logoRes, faviconRes] = await Promise.all([
        axios.get(`${API}/admin/logo-settings`),
        axios.get(`${API}/admin/favicon-settings`)
      ]);
      setLogoSettings(logoRes.data);
      setFaviconSettings(faviconRes.data);
    } catch (error) {
      console.error('Failed to fetch branding settings:', error);
    } finally {
      setLoading(false);
    }
  };

  // ============ LOGO HANDLERS ============
  const handleLogoFileSelect = async (e) => {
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

    setUploadingLogo(true);
    try {
      // Convert to base64 for preview and storage
      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUrl = event.target.result;
        setLogoSettings(prev => ({ ...prev, logo_url: dataUrl }));
        toast.success('Logo uploaded - Click Save to apply');
        setUploadingLogo(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Failed to upload logo');
      setUploadingLogo(false);
    }
  };

  const saveLogo = async () => {
    setSavingLogo(true);
    try {
      await axios.put(`${API}/admin/logo-settings`, logoSettings);
      toast.success('Logo settings saved');
    } catch (error) {
      toast.error('Failed to save logo settings');
    } finally {
      setSavingLogo(false);
    }
  };

  // ============ FAVICON HANDLERS ============
  const handleFaviconFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/x-icon', 'image/svg+xml', 'image/vnd.microsoft.icon'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Allowed: PNG, JPG, ICO, SVG');
      return;
    }

    if (file.size > 512 * 1024) {
      toast.error('Favicon must be less than 512KB');
      return;
    }

    // Validate square aspect ratio
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    
    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      
      if (Math.abs(img.width - img.height) > 5) {
        toast.error('Favicon must be square (equal width and height)');
        return;
      }

      if (img.width < 16 || img.width > 512) {
        toast.error('Favicon size must be between 16x16 and 512x512 pixels');
        return;
      }

      setUploadingFavicon(true);
      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await axios.post(`${API}/admin/favicon-upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        setFaviconSettings(prev => ({
          ...prev,
          favicon_url: response.data.favicon_url,
          updated_at: response.data.cache_bust
        }));

        // Update favicon in browser immediately
        updateBrowserFavicon(response.data.favicon_url);
        
        toast.success('Favicon updated successfully!');
      } catch (error) {
        toast.error(error.response?.data?.detail || 'Failed to upload favicon');
      } finally {
        setUploadingFavicon(false);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      toast.error('Failed to read image file');
    };

    img.src = objectUrl;
  };

  const saveFavicon = async () => {
    setSavingFavicon(true);
    try {
      const response = await axios.put(`${API}/admin/favicon-settings`, faviconSettings);
      updateBrowserFavicon(faviconSettings.favicon_url + '?v=' + Date.now());
      toast.success('Favicon settings saved');
    } catch (error) {
      toast.error('Failed to save favicon settings');
    } finally {
      setSavingFavicon(false);
    }
  };

  // Update favicon in browser tab dynamically
  const updateBrowserFavicon = (url) => {
    const cacheBust = `?v=${Date.now()}`;
    const faviconUrl = url + (url.includes('?') ? '&cb=' : '?cb=') + Date.now();
    
    // Remove existing favicons
    const existingLinks = document.querySelectorAll("link[rel*='icon']");
    existingLinks.forEach(link => link.remove());

    // Add new favicons
    const sizes = ['16x16', '32x32', '48x48'];
    sizes.forEach(size => {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/png';
      link.sizes = size;
      link.href = faviconUrl;
      document.head.appendChild(link);
    });

    // Apple touch icon
    const appleLink = document.createElement('link');
    appleLink.rel = 'apple-touch-icon';
    appleLink.href = faviconUrl;
    document.head.appendChild(appleLink);
  };

  if (loading) {
    return <div className="text-center py-16 text-ash-grey">Loading branding settings...</div>;
  }

  return (
    <div className="space-y-8" data-testid="branding-tab">
      <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Branding & Appearance</h2>

      {/* ============ LOGO SECTION ============ */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <ImageIcon className="w-6 h-6" />
          <h3 className="font-syne font-bold text-lg uppercase">Logo Settings</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Logo Upload */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-3">Logo Image</label>
            <div 
              onClick={() => logoInputRef.current?.click()}
              className="border-2 border-dashed border-ash-grey/30 hover:border-ash-grey/50 p-8 text-center cursor-pointer transition-colors"
            >
              {logoSettings.logo_url ? (
                <img src={logoSettings.logo_url} alt="Logo Preview" className="max-h-24 mx-auto object-contain" />
              ) : (
                <div className="text-ash-grey">
                  <Upload className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm">Click to upload logo</p>
                </div>
              )}
            </div>
            <input 
              ref={logoInputRef}
              type="file" 
              accept="image/*" 
              onChange={handleLogoFileSelect}
              className="hidden"
            />
            {uploadingLogo && <p className="text-xs text-ash-grey mt-2">Uploading...</p>}
          </div>

          {/* Logo Size Controls */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2 flex items-center gap-2">
                <Monitor className="w-4 h-4" /> Desktop Width (px)
              </label>
              <input 
                type="number" 
                value={logoSettings.header_desktop_width || 120}
                onChange={(e) => setLogoSettings(prev => ({ ...prev, header_desktop_width: parseInt(e.target.value) || 120 }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2 flex items-center gap-2">
                <Tablet className="w-4 h-4" /> Tablet Width (px)
              </label>
              <input 
                type="number" 
                value={logoSettings.header_tablet_width || 100}
                onChange={(e) => setLogoSettings(prev => ({ ...prev, header_tablet_width: parseInt(e.target.value) || 100 }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2 flex items-center gap-2">
                <Smartphone className="w-4 h-4" /> Mobile Width (px)
              </label>
              <input 
                type="number" 
                value={logoSettings.header_mobile_width || 80}
                onChange={(e) => setLogoSettings(prev => ({ ...prev, header_mobile_width: parseInt(e.target.value) || 80 }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Logo Preview */}
        {logoSettings.logo_url && (
          <div className="mt-6 p-4 bg-dheet-black/50 border border-ash-grey/20">
            <p className="text-xs text-ash-grey uppercase mb-4">Responsive Logo Preview</p>
            <div className="flex items-end gap-8 flex-wrap">
              <div className="text-center">
                <img src={logoSettings.logo_url} alt="Desktop" style={{ width: `${logoSettings.header_desktop_width}px` }} className="object-contain mx-auto" />
                <p className="text-xs text-ash-grey mt-2">Desktop ({logoSettings.header_desktop_width}px)</p>
              </div>
              <div className="text-center">
                <img src={logoSettings.logo_url} alt="Tablet" style={{ width: `${logoSettings.header_tablet_width}px` }} className="object-contain mx-auto" />
                <p className="text-xs text-ash-grey mt-2">Tablet ({logoSettings.header_tablet_width}px)</p>
              </div>
              <div className="text-center">
                <img src={logoSettings.logo_url} alt="Mobile" style={{ width: `${logoSettings.header_mobile_width}px` }} className="object-contain mx-auto" />
                <p className="text-xs text-ash-grey mt-2">Mobile ({logoSettings.header_mobile_width}px)</p>
              </div>
            </div>
          </div>
        )}

        {/* Additional Logo Settings */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Footer Width (px)</label>
            <input 
              type="number" 
              value={logoSettings.footer_width || 100}
              onChange={(e) => setLogoSettings(prev => ({ ...prev, footer_width: parseInt(e.target.value) || 100 }))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">About Page Width (px)</label>
            <input 
              type="number" 
              value={logoSettings.about_page_width || 180}
              onChange={(e) => setLogoSettings(prev => ({ ...prev, about_page_width: parseInt(e.target.value) || 180 }))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-ash-grey uppercase mb-2">Alt Text (SEO)</label>
            <input 
              type="text" 
              value={logoSettings.alt_text || ''}
              onChange={(e) => setLogoSettings(prev => ({ ...prev, alt_text: e.target.value }))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
            />
          </div>
        </div>

        <button 
          onClick={saveLogo}
          disabled={savingLogo}
          className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {savingLogo ? 'Saving...' : 'Save Logo Settings'}
        </button>
      </div>

      {/* ============ FAVICON SECTION (COMPLETELY SEPARATE) ============ */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Globe className="w-6 h-6" />
          <h3 className="font-syne font-bold text-lg uppercase">Favicon Settings</h3>
          <span className="text-xs text-ash-grey">(Browser Tab Icon)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Favicon Upload */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-3">Favicon Image</label>
            <div 
              onClick={() => faviconInputRef.current?.click()}
              className="border-2 border-dashed border-ash-grey/30 hover:border-ash-grey/50 p-8 text-center cursor-pointer transition-colors"
            >
              {faviconSettings.favicon_url ? (
                <img src={faviconSettings.favicon_url} alt="Favicon" className="w-16 h-16 mx-auto object-contain" />
              ) : (
                <div className="text-ash-grey">
                  <Upload className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm">Click to upload favicon</p>
                </div>
              )}
            </div>
            <input 
              ref={faviconInputRef}
              type="file" 
              accept=".png,.jpg,.jpeg,.ico,.svg"
              onChange={handleFaviconFileSelect}
              className="hidden"
            />
            {uploadingFavicon && <p className="text-xs text-ash-grey mt-2">Uploading & applying...</p>}
            
            <div className="mt-3 text-xs text-ash-grey space-y-1">
              <p>✓ Formats: PNG, JPG, ICO, SVG</p>
              <p>✓ Must be square (e.g., 32×32, 64×64)</p>
              <p>✓ Max size: 512KB</p>
            </div>
          </div>

          {/* Favicon Preview */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-3">Preview</label>
            
            {/* Browser Tab Preview */}
            <div className="bg-[#3c3c3c] rounded-t-lg p-2 max-w-xs">
              <div className="flex items-center gap-2 bg-[#2d2d2d] rounded px-3 py-2">
                {faviconSettings.favicon_url ? (
                  <img src={faviconSettings.favicon_url} alt="Tab" className="w-4 h-4 object-contain" />
                ) : (
                  <div className="w-4 h-4 bg-ash-grey/30 rounded" />
                )}
                <span className="text-xs text-white truncate">The Dheet Club</span>
                <span className="text-ash-grey ml-auto">×</span>
              </div>
            </div>
            
            {/* Size Previews */}
            {faviconSettings.favicon_url && (
              <div className="mt-4 flex items-end gap-6">
                <div className="text-center">
                  <img src={faviconSettings.favicon_url} alt="16x16" className="w-4 h-4 mx-auto object-contain" />
                  <p className="text-xs text-ash-grey mt-1">16×16</p>
                </div>
                <div className="text-center">
                  <img src={faviconSettings.favicon_url} alt="32x32" className="w-8 h-8 mx-auto object-contain" />
                  <p className="text-xs text-ash-grey mt-1">32×32</p>
                </div>
                <div className="text-center">
                  <img src={faviconSettings.favicon_url} alt="48x48" className="w-12 h-12 mx-auto object-contain" />
                  <p className="text-xs text-ash-grey mt-1">48×48</p>
                </div>
              </div>
            )}

            {/* Favicon Size Selector */}
            <div className="mt-6">
              <label className="block text-xs text-ash-grey uppercase mb-2">Default Size</label>
              <select 
                value={faviconSettings.size || 32}
                onChange={(e) => setFaviconSettings(prev => ({ ...prev, size: parseInt(e.target.value) }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
              >
                <option value={16}>16×16 (Small)</option>
                <option value={32}>32×32 (Standard)</option>
                <option value={48}>48×48 (Large)</option>
              </select>
            </div>
          </div>
        </div>

        <button 
          onClick={saveFavicon}
          disabled={savingFavicon}
          className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {savingFavicon ? 'Saving...' : 'Save Favicon Settings'}
        </button>
      </div>

      {/* ============ BRAND COLORS SECTION ============ */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-dheet-black via-bone-white to-sand-beige" />
          <h3 className="font-syne font-bold text-lg uppercase">Default Brand Colors</h3>
        </div>
        
        <p className="text-sm text-ash-grey mb-6">
          These are the website's default color codes. Use these for consistency across all settings.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Dheet Black */}
          <div className="group">
            <div 
              className="h-20 rounded-t border border-ash-grey/30 flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
              style={{ backgroundColor: '#0E0E0E' }}
              onClick={() => {navigator.clipboard.writeText('#0E0E0E'); toast.success('Copied #0E0E0E');}}
              title="Click to copy"
            >
              <span className="text-bone-white text-xs opacity-0 group-hover:opacity-100 transition-opacity">Click to copy</span>
            </div>
            <div className="bg-dheet-black/30 border border-t-0 border-ash-grey/30 p-3 rounded-b">
              <p className="font-bold text-sm">Dheet Black</p>
              <p className="text-xs text-ash-grey font-mono">#0E0E0E</p>
              <p className="text-xs text-ash-grey mt-1">Primary dark / Background</p>
            </div>
          </div>

          {/* Bone White */}
          <div className="group">
            <div 
              className="h-20 rounded-t border border-ash-grey/30 flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
              style={{ backgroundColor: '#EDE9E2' }}
              onClick={() => {navigator.clipboard.writeText('#EDE9E2'); toast.success('Copied #EDE9E2');}}
              title="Click to copy"
            >
              <span className="text-dheet-black text-xs opacity-0 group-hover:opacity-100 transition-opacity">Click to copy</span>
            </div>
            <div className="bg-dheet-black/30 border border-t-0 border-ash-grey/30 p-3 rounded-b">
              <p className="font-bold text-sm">Bone White</p>
              <p className="text-xs text-ash-grey font-mono">#EDE9E2</p>
              <p className="text-xs text-ash-grey mt-1">Primary light / Text</p>
            </div>
          </div>

          {/* Ash Grey */}
          <div className="group">
            <div 
              className="h-20 rounded-t border border-ash-grey/30 flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
              style={{ backgroundColor: '#7A7A7A' }}
              onClick={() => {navigator.clipboard.writeText('#7A7A7A'); toast.success('Copied #7A7A7A');}}
              title="Click to copy"
            >
              <span className="text-bone-white text-xs opacity-0 group-hover:opacity-100 transition-opacity">Click to copy</span>
            </div>
            <div className="bg-dheet-black/30 border border-t-0 border-ash-grey/30 p-3 rounded-b">
              <p className="font-bold text-sm">Ash Grey</p>
              <p className="text-xs text-ash-grey font-mono">#7A7A7A</p>
              <p className="text-xs text-ash-grey mt-1">Secondary / Muted text</p>
            </div>
          </div>

          {/* Sand Beige */}
          <div className="group">
            <div 
              className="h-20 rounded-t border border-ash-grey/30 flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
              style={{ backgroundColor: '#CFC6B8' }}
              onClick={() => {navigator.clipboard.writeText('#CFC6B8'); toast.success('Copied #CFC6B8');}}
              title="Click to copy"
            >
              <span className="text-dheet-black text-xs opacity-0 group-hover:opacity-100 transition-opacity">Click to copy</span>
            </div>
            <div className="bg-dheet-black/30 border border-t-0 border-ash-grey/30 p-3 rounded-b">
              <p className="font-bold text-sm">Sand Beige</p>
              <p className="text-xs text-ash-grey font-mono">#CFC6B8</p>
              <p className="text-xs text-ash-grey mt-1">Accent / Hover states</p>
            </div>
          </div>
        </div>

        {/* Quick Copy All */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => {
              const colors = 'Dheet Black: #0E0E0E\nBone White: #EDE9E2\nAsh Grey: #7A7A7A\nSand Beige: #CFC6B8';
              navigator.clipboard.writeText(colors);
              toast.success('All color codes copied!');
            }}
            className="bg-bone-white/10 border border-ash-grey/30 px-4 py-2 text-sm hover:bg-bone-white/20 transition-colors"
          >
            📋 Copy All Colors
          </button>
          <button
            onClick={() => {
              const css = ':root {\n  --dheet-black: #0E0E0E;\n  --bone-white: #EDE9E2;\n  --ash-grey: #7A7A7A;\n  --sand-beige: #CFC6B8;\n}';
              navigator.clipboard.writeText(css);
              toast.success('CSS variables copied!');
            }}
            className="bg-bone-white/10 border border-ash-grey/30 px-4 py-2 text-sm hover:bg-bone-white/20 transition-colors"
          >
            🎨 Copy as CSS Variables
          </button>
        </div>
      </div>

      {/* Info Note */}
      <div className="bg-blue-500/10 border border-blue-500/30 p-4 text-sm">
        <p className="font-bold mb-2">Note:</p>
        <ul className="list-disc list-inside text-ash-grey space-y-1">
          <li>Logo and Favicon are managed separately - changing one does NOT affect the other</li>
          <li>Favicon updates apply instantly to the browser tab</li>
          <li>For best results, use a square PNG image for favicon</li>
          <li>Click on any color swatch to copy its hex code</li>
        </ul>
      </div>
    </div>
  );
};

export default BrandingTab;
