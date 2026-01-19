import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Upload, Save, RefreshCw, Eye, AlertCircle, CheckCircle, Image as ImageIcon } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BrandingTab = () => {
  const [logoSettings, setLogoSettings] = useState(null);
  const [faviconSettings, setFaviconSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [faviconPreview, setFaviconPreview] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const [logoResponse, faviconResponse] = await Promise.all([
        axios.get(`${API}/admin/logo-settings`),
        axios.get(`${API}/admin/favicon-settings`)
      ]);
      setLogoSettings(logoResponse.data);
      setFaviconSettings(faviconResponse.data);
    } catch (error) {
      console.error('Failed to fetch branding settings:', error);
      toast.error('Failed to load branding settings');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/admin/upload-image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setLogoSettings({
        ...logoSettings,
        logo_url: response.data.url
      });
      setLogoPreview(response.data.url);
      toast.success('Logo uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleFaviconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/x-icon', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Allowed: PNG, JPG, ICO, SVG');
      return;
    }

    // Validate file size (max 512KB)
    if (file.size > 512 * 1024) {
      toast.error('Favicon must be less than 512KB');
      return;
    }

    // Check if image is square (for better favicon quality)
    const img = new Image();
    img.onload = async () => {
      if (img.width !== img.height) {
        toast.error('Favicon should be square (equal width and height) for best results');
        return;
      }

      setUploadingFavicon(true);
      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await axios.post(`${API}/admin/favicon-upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        setFaviconSettings({
          ...faviconSettings,
          favicon_url: response.data.favicon_url,
          updated_at: response.data.cache_bust
        });
        setFaviconPreview(response.data.favicon_url);
        toast.success('Favicon uploaded successfully');
        
        // Force favicon refresh in browser
        updateFaviconInDOM(response.data.favicon_url);
      } catch (error) {
        toast.error('Failed to upload favicon');
      } finally {
        setUploadingFavicon(false);
      }
    };
    img.src = URL.createObjectURL(file);
  };

  const updateFaviconInDOM = (faviconUrl) => {
    // Update favicon in current page
    const link = document.querySelector("link[rel*='icon']") || document.createElement('link');
    link.type = 'image/x-icon';
    link.rel = 'shortcut icon';
    link.href = faviconUrl + '?v=' + Date.now(); // Cache busting
    document.getElementsByTagName('head')[0].appendChild(link);
  };

  const saveLogoSettings = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/logo-settings`, logoSettings);
      toast.success('Logo settings saved');
      fetchSettings(); // Refresh to get updated data
    } catch (error) {
      toast.error('Failed to save logo settings');
    } finally {
      setSaving(false);
    }
  };

  const saveFaviconSettings = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/favicon-settings`, faviconSettings);
      toast.success('Favicon settings saved');
      fetchSettings(); // Refresh to get updated data
    } catch (error) {
      toast.error('Failed to save favicon settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-ash-grey" />
        <span className="ml-2 text-ash-grey">Loading branding settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="branding-tab">
      <div className="flex items-center justify-between">
        <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Branding & Appearance</h2>
        <div className="text-xs text-ash-grey">
          <AlertCircle className="w-4 h-4 inline mr-1" />
          Logo and Favicon are managed separately
        </div>
      </div>

      {/* Logo Settings */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <ImageIcon className="w-5 h-5" />
          <h3 className="font-bold text-lg">Logo Settings</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Logo Upload & Preview */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Logo Image</label>
              <div className="border-2 border-dashed border-ash-grey/30 p-6 text-center">
                {logoSettings?.logo_url || logoPreview ? (
                  <div className="space-y-4">
                    <img 
                      src={logoPreview || logoSettings.logo_url} 
                      alt="Logo Preview" 
                      className="max-h-24 mx-auto object-contain"
                      style={{ maxWidth: '200px' }}
                    />
                    <p className="text-xs text-ash-grey">Current Logo</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <ImageIcon className="w-12 h-12 mx-auto text-ash-grey" />
                    <p className="text-sm text-ash-grey">No logo uploaded</p>
                  </div>
                )}
                
                <label className="inline-block mt-4 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige cursor-pointer">
                  {uploadingLogo ? (
                    <>
                      <RefreshCw className="w-4 h-4 inline mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 inline mr-2" />
                      Upload Logo
                    </>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleLogoUpload} 
                    className="hidden" 
                    disabled={uploadingLogo}
                  />
                </label>
              </div>
            </div>

            {/* Logo Live Preview */}
            <div className="bg-dheet-black/50 border border-ash-grey/20 p-4">
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Live Preview
              </h4>
              <div className="space-y-3">
                {/* Header Preview */}
                <div className="bg-white p-2 flex items-center">
                  <img 
                    src={logoPreview || logoSettings?.logo_url || '/placeholder-logo.png'} 
                    alt="Header Logo" 
                    style={{ 
                      height: `${logoSettings?.header_desktop_width || 120}px`,
                      maxWidth: '200px'
                    }}
                    className="object-contain"
                  />
                  <span className="ml-4 text-black text-sm">Header (Desktop)</span>
                </div>
                
                {/* Footer Preview */}
                <div className="bg-gray-800 p-2 flex items-center">
                  <img 
                    src={logoPreview || logoSettings?.logo_url || '/placeholder-logo.png'} 
                    alt="Footer Logo" 
                    style={{ 
                      height: `${logoSettings?.footer_width || 100}px`,
                      maxWidth: '150px'
                    }}
                    className="object-contain"
                  />
                  <span className="ml-4 text-white text-sm">Footer</span>
                </div>
              </div>
            </div>
          </div>

          {/* Logo Size Controls */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm uppercase text-ash-grey">Size Controls</h4>
            
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Header Desktop Width (px)</label>
                <input 
                  type="number" 
                  min="50" 
                  max="300"
                  value={logoSettings?.header_desktop_width || 120} 
                  onChange={(e) => setLogoSettings({...logoSettings, header_desktop_width: parseInt(e.target.value)})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
                />
              </div>
              
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Header Tablet Width (px)</label>
                <input 
                  type="number" 
                  min="40" 
                  max="250"
                  value={logoSettings?.header_tablet_width || 100} 
                  onChange={(e) => setLogoSettings({...logoSettings, header_tablet_width: parseInt(e.target.value)})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
                />
              </div>
              
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Header Mobile Width (px)</label>
                <input 
                  type="number" 
                  min="30" 
                  max="200"
                  value={logoSettings?.header_mobile_width || 80} 
                  onChange={(e) => setLogoSettings({...logoSettings, header_mobile_width: parseInt(e.target.value)})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
                />
              </div>
              
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Footer Width (px)</label>
                <input 
                  type="number" 
                  min="50" 
                  max="200"
                  value={logoSettings?.footer_width || 100} 
                  onChange={(e) => setLogoSettings({...logoSettings, footer_width: parseInt(e.target.value)})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
                />
              </div>
              
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">About Page Width (px)</label>
                <input 
                  type="number" 
                  min="100" 
                  max="400"
                  value={logoSettings?.about_page_width || 180} 
                  onChange={(e) => setLogoSettings({...logoSettings, about_page_width: parseInt(e.target.value)})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
                />
              </div>
              
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Auth Page Width (px)</label>
                <input 
                  type="number" 
                  min="50" 
                  max="250"
                  value={logoSettings?.auth_page_width || 100} 
                  onChange={(e) => setLogoSettings({...logoSettings, auth_page_width: parseInt(e.target.value)})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
                />
              </div>
            </div>

            {/* Logo Display Options */}
            <div className="space-y-3 pt-4 border-t border-ash-grey/20">
              <h4 className="font-medium text-sm uppercase text-ash-grey">Display Options</h4>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={logoSettings?.show_in_header || false} 
                  onChange={(e) => setLogoSettings({...logoSettings, show_in_header: e.target.checked})}
                  className="w-4 h-4 accent-bone-white" 
                />
                <span className="text-sm">Show in Header</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={logoSettings?.show_in_footer || false} 
                  onChange={(e) => setLogoSettings({...logoSettings, show_in_footer: e.target.checked})}
                  className="w-4 h-4 accent-bone-white" 
                />
                <span className="text-sm">Show in Footer</span>
              </label>
            </div>

            {/* Alt Text */}
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Alt Text (SEO)</label>
              <input 
                type="text" 
                value={logoSettings?.alt_text || ''} 
                onChange={(e) => setLogoSettings({...logoSettings, alt_text: e.target.value})}
                placeholder="THE DHEET CLUB"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" 
              />
            </div>
          </div>
        </div>

        <button 
          onClick={saveLogoSettings} 
          disabled={saving}
          className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
        >
          {saving ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Logo Settings
            </>
          )}
        </button>
      </div>

      {/* Favicon Settings */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-5 h-5 bg-bone-white rounded-sm flex items-center justify-center">
            <div className="w-3 h-3 bg-dheet-black rounded-sm"></div>
          </div>
          <h3 className="font-bold text-lg">Favicon Settings</h3>
          <div className="text-xs text-ash-grey bg-yellow-500/10 px-2 py-1 rounded">
            Separate from Logo
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Favicon Upload & Preview */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Favicon Image</label>
              <div className="border-2 border-dashed border-ash-grey/30 p-6 text-center">
                {faviconSettings?.favicon_url || faviconPreview ? (
                  <div className="space-y-4">
                    <img 
                      src={faviconPreview || faviconSettings.favicon_url} 
                      alt="Favicon Preview" 
                      className="w-16 h-16 mx-auto object-contain border border-ash-grey/20"
                    />
                    <p className="text-xs text-ash-grey">Current Favicon</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-12 h-12 mx-auto bg-ash-grey/20 rounded flex items-center justify-center">
                      <div className="w-6 h-6 bg-ash-grey rounded-sm"></div>
                    </div>
                    <p className="text-sm text-ash-grey">No favicon uploaded</p>
                  </div>
                )}
                
                <label className="inline-block mt-4 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige cursor-pointer">
                  {uploadingFavicon ? (
                    <>
                      <RefreshCw className="w-4 h-4 inline mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 inline mr-2" />
                      Upload Favicon
                    </>
                  )}
                  <input 
                    type="file" 
                    accept=".png,.jpg,.jpeg,.ico,.svg" 
                    onChange={handleFaviconUpload} 
                    className="hidden" 
                    disabled={uploadingFavicon}
                  />
                </label>
              </div>
              <div className="mt-2 text-xs text-ash-grey">
                <p>• Recommended: 32×32px or 16×16px</p>
                <p>• Formats: PNG, JPG, ICO, SVG</p>
                <p>• Max size: 512KB</p>
                <p>• Square images work best</p>
              </div>
            </div>

            {/* Favicon Browser Preview */}
            <div className="bg-dheet-black/50 border border-ash-grey/20 p-4">
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Browser Tab Preview
              </h4>
              <div className="bg-gray-100 p-2 rounded flex items-center gap-2 text-black text-sm">
                <img 
                  src={faviconPreview || faviconSettings?.favicon_url || '/favicon.ico'} 
                  alt="Favicon" 
                  className="w-4 h-4 object-contain"
                />
                <span>THE DHEET CLUB - Admin Panel</span>
              </div>
            </div>
          </div>

          {/* Favicon Size Controls */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm uppercase text-ash-grey">Favicon Controls</h4>
            
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Favicon Size (px)</label>
              <select 
                value={faviconSettings?.size || 32} 
                onChange={(e) => setFaviconSettings({...faviconSettings, size: parseInt(e.target.value)})}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white"
              >
                <option value={16}>16×16 (Standard)</option>
                <option value={32}>32×32 (Recommended)</option>
                <option value={48}>48×48 (High DPI)</option>
              </select>
              <p className="text-xs text-ash-grey mt-1">32×32 is recommended for modern browsers</p>
            </div>

            {/* Favicon Status */}
            <div className="bg-dheet-black/50 border border-ash-grey/20 p-4">
              <h4 className="text-sm font-medium mb-3">Status</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm">Favicon configured</span>
                </div>
                {faviconSettings?.updated_at && (
                  <div className="text-xs text-ash-grey">
                    Last updated: {new Date(faviconSettings.updated_at).toLocaleString()}
                  </div>
                )}
              </div>
            </div>

            {/* Cache Busting Info */}
            <div className="bg-blue-500/10 border border-blue-500/20 p-4">
              <h4 className="text-sm font-medium mb-2 text-blue-400">Auto Cache-Busting</h4>
              <p className="text-xs text-ash-grey">
                Favicon changes are automatically applied with cache-busting to ensure immediate updates across all browsers.
              </p>
            </div>
          </div>
        </div>

        <button 
          onClick={saveFaviconSettings} 
          disabled={saving}
          className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
        >
          {saving ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Favicon Settings
            </>
          )}
        </button>
      </div>

      {/* Important Notes */}
      <div className="bg-yellow-500/10 border border-yellow-500/20 p-4">
        <h4 className="font-medium text-yellow-400 mb-2 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          Important Notes
        </h4>
        <ul className="text-sm text-ash-grey space-y-1">
          <li>• Logo and Favicon are completely separate - changing one does not affect the other</li>
          <li>• Logo sizes are responsive and can be customized for different screen sizes</li>
          <li>• Favicon changes are applied immediately with automatic cache-busting</li>
          <li>• For best results, use square images for favicons (16×16, 32×32, or 48×48)</li>
          <li>• Logo supports any aspect ratio and will be scaled proportionally</li>
        </ul>
      </div>
    </div>
  );
};

export default BrandingTab;