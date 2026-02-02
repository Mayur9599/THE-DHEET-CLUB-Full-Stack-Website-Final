/**
 * Store Settings - SINGLE SOURCE OF TRUTH
 * Operational settings only (no branding duplicates):
 * - Store Configuration
 * - Payment Settings
 * - Email Settings
 * - Cart Recovery
 * - Appearance (Grid, Header, Copyright, Announcements)
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Settings, Store, CreditCard, Mail, ShoppingCart, Layout, Bell, Search,
  Save, RefreshCw, Eye, EyeOff, CheckCircle, AlertCircle
} from 'lucide-react';
import { CopyrightSettings, GridSettings, AnnouncementSettings, HeaderSettings } from './SettingsModules';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= Store Configuration =============
const StoreConfig = () => {
  const [store, setStore] = useState({
    store_name: '',
    min_order_amount: 0,
    cod_enabled: true,
    cod_fee: 150,
    low_stock_threshold: 5,
    enable_wishlist: true,
    store_paused: false
  });
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await axios.get(`${API}/admin/settings`, { headers });
        if (res.data) setStore(prev => ({ ...prev, ...res.data }));
      } catch (err) {
        console.error('Failed to fetch store settings:', err);
      }
    };
    fetchSettings();
  }, [token]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.put(`${API}/admin/settings`, store, { headers });
      toast.success('Store settings saved');
    } catch (error) {
      console.error('Save error:', error.response?.data || error.message);
      toast.error(error.response?.data?.detail || 'Unable to save store settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Store Name</label>
          <input
            type="text"
            value={store.store_name}
            onChange={(e) => setStore(prev => ({ ...prev, store_name: e.target.value }))}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Min Order Amount (₹)</label>
          <input
            type="number"
            value={store.min_order_amount}
            onChange={(e) => setStore(prev => ({ ...prev, min_order_amount: parseInt(e.target.value) || 0 }))}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">COD Fee (₹)</label>
          <input
            type="number"
            value={store.cod_fee}
            onChange={(e) => setStore(prev => ({ ...prev, cod_fee: parseInt(e.target.value) || 0 }))}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Low Stock Threshold</label>
          <input
            type="number"
            value={store.low_stock_threshold}
            onChange={(e) => setStore(prev => ({ ...prev, low_stock_threshold: parseInt(e.target.value) || 5 }))}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={store.cod_enabled}
            onChange={(e) => setStore(prev => ({ ...prev, cod_enabled: e.target.checked }))}
            className="w-4 h-4 accent-bone-white"
          />
          <span>COD Enabled</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={store.enable_wishlist}
            onChange={(e) => setStore(prev => ({ ...prev, enable_wishlist: e.target.checked }))}
            className="w-4 h-4 accent-bone-white"
          />
          <span>Enable Wishlist</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-red-400">
          <input
            type="checkbox"
            checked={store.store_paused}
            onChange={(e) => setStore(prev => ({ ...prev, store_paused: e.target.checked }))}
            className="w-4 h-4 accent-red-500"
          />
          <span>Pause Store</span>
        </label>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
      >
        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Save Store Settings
      </button>
    </div>
  );
};

// ============= Payment Settings =============
const PaymentSettings = () => {
  const [settings, setSettings] = useState({
    razorpay_enabled: true,
    razorpay_mode: 'test',
    razorpay_test_key_id: '',
    razorpay_live_key_id: '',
    cod_enabled: true,
    cod_advance_amount: 150,
    min_order_for_cod: 0,
    max_order_for_cod: 50000
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [settingsRes, statusRes] = await Promise.all([
          axios.get(`${API}/admin/payment-settings`),
          axios.get(`${API}/admin/razorpay-status`)
        ]);
        if (settingsRes.data) setSettings(prev => ({ ...prev, ...settingsRes.data }));
        if (statusRes.data) setStatus(statusRes.data);
      } catch (err) {
        console.error('Failed to fetch payment settings');
      }
    };
    fetch();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/payment-settings`, settings);
      toast.success('Payment settings saved');
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Razorpay Status */}
      {status && (
        <div className={`p-4 border ${status.configured ? 'bg-green-500/10 border-green-500/30' : 'bg-yellow-500/10 border-yellow-500/30'}`}>
          <div className="flex items-center gap-2">
            {status.configured ? (
              <CheckCircle className="w-5 h-5 text-green-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-yellow-400" />
            )}
            <span className={status.configured ? 'text-green-400' : 'text-yellow-400'}>
              Razorpay: {status.mode?.toUpperCase()} mode {status.configured ? '(Configured)' : '(Not configured)'}
            </span>
          </div>
        </div>
      )}

      {/* Razorpay Settings */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <h4 className="font-bold uppercase mb-4">Razorpay Configuration</h4>
        <div className="space-y-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.razorpay_enabled}
              onChange={(e) => setSettings(prev => ({ ...prev, razorpay_enabled: e.target.checked }))}
              className="w-4 h-4 accent-bone-white"
            />
            <span>Enable Razorpay</span>
          </label>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Mode</label>
            <select
              value={settings.razorpay_mode}
              onChange={(e) => setSettings(prev => ({ ...prev, razorpay_mode: e.target.value }))}
              className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
            >
              <option value="test">Test Mode</option>
              <option value="live">Live Mode</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Test Key ID</label>
              <input
                type="text"
                value={settings.razorpay_test_key_id}
                onChange={(e) => setSettings(prev => ({ ...prev, razorpay_test_key_id: e.target.value }))}
                className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white font-mono text-sm"
                placeholder="rzp_test_..."
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Live Key ID</label>
              <input
                type="text"
                value={settings.razorpay_live_key_id}
                onChange={(e) => setSettings(prev => ({ ...prev, razorpay_live_key_id: e.target.value }))}
                className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white font-mono text-sm"
                placeholder="rzp_live_..."
              />
            </div>
          </div>
        </div>
      </div>

      {/* COD Settings */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <h4 className="font-bold uppercase mb-4">Cash on Delivery</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Advance Amount (₹)</label>
            <input
              type="number"
              value={settings.cod_advance_amount}
              onChange={(e) => setSettings(prev => ({ ...prev, cod_advance_amount: parseInt(e.target.value) || 0 }))}
              className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Min Order for COD (₹)</label>
            <input
              type="number"
              value={settings.min_order_for_cod}
              onChange={(e) => setSettings(prev => ({ ...prev, min_order_for_cod: parseInt(e.target.value) || 0 }))}
              className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Max Order for COD (₹)</label>
            <input
              type="number"
              value={settings.max_order_for_cod}
              onChange={(e) => setSettings(prev => ({ ...prev, max_order_for_cod: parseInt(e.target.value) || 0 }))}
              className="w-full bg-dheet-black border border-ash-grey/20 px-4 py-2 text-bone-white"
            />
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
      >
        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Save Payment Settings
      </button>
    </div>
  );
};

// ============= Email Settings =============
const EmailSettings = () => {
  const [settings, setSettings] = useState({
    order_confirmation: true,
    order_shipped: true,
    order_delivered: true,
    order_cancelled: true,
    return_approved: true,
    return_rejected: true
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API}/admin/email-settings`);
        if (res.data) setSettings(res.data);
      } catch (err) {
        console.error('Failed to fetch email settings');
      }
    };
    fetch();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/email-settings`, settings);
      toast.success('Email settings saved');
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const emailTypes = [
    { key: 'order_confirmation', label: 'Order Confirmation' },
    { key: 'order_shipped', label: 'Order Shipped' },
    { key: 'order_delivered', label: 'Order Delivered' },
    { key: 'order_cancelled', label: 'Order Cancelled' },
    { key: 'return_approved', label: 'Return Approved' },
    { key: 'return_rejected', label: 'Return Rejected' }
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm text-ash-grey">Enable or disable automated email notifications for various order events.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {emailTypes.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-3 p-4 bg-ash-grey/10 border border-ash-grey/20 cursor-pointer hover:border-ash-grey/40">
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={(e) => setSettings(prev => ({ ...prev, [key]: e.target.checked }))}
              className="w-5 h-5 accent-green-500"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
      >
        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Save Email Settings
      </button>
    </div>
  );
};

// ============= SEO Settings =============
const SEOSettings = () => {
  const [settings, setSettings] = useState({
    site_name: '',
    default_title: '',
    default_description: '',
    default_image: '',
    organization_description: '',
    keywords: '',
    social_links: {
      instagram: '',
      facebook: '',
      twitter: '',
      youtube: ''
    }
  });
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await axios.get(`${API}/admin/seo-settings`, { headers });
        if (res.data) {
          setSettings(prev => ({ ...prev, ...res.data }));
        }
      } catch (err) {
        console.error('Failed to fetch SEO settings:', err);
      }
    };
    fetchSettings();
  }, [token]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.put(`${API}/admin/seo-settings`, settings, { headers });
      toast.success('SEO settings saved - Changes will reflect on frontend');
    } catch (error) {
      toast.error('Failed to save SEO settings');
    } finally {
      setSaving(false);
    }
  };

  const updateSocialLink = (platform, value) => {
    setSettings(prev => ({
      ...prev,
      social_links: { ...prev.social_links, [platform]: value }
    }));
  };

  return (
    <div className="space-y-6" data-testid="seo-settings">
      <p className="text-sm text-ash-grey">
        Global SEO settings control how your site appears in search engines and social media shares.
        These settings are the single source of truth for all SEO across your site.
      </p>

      {/* Basic SEO */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 space-y-4">
        <h4 className="font-bold uppercase text-sm">Basic SEO</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Site Name</label>
            <input
              type="text"
              value={settings.site_name}
              onChange={(e) => setSettings(prev => ({ ...prev, site_name: e.target.value }))}
              placeholder="THE DHEET CLUB"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Default Page Title</label>
            <input
              type="text"
              value={settings.default_title}
              onChange={(e) => setSettings(prev => ({ ...prev, default_title: e.target.value }))}
              placeholder="THE DHEET CLUB - Premium Men's Streetwear"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Default Meta Description</label>
          <textarea
            value={settings.default_description}
            onChange={(e) => setSettings(prev => ({ ...prev, default_description: e.target.value }))}
            placeholder="Premium streetwear for men. Oversized t-shirts, regular fit essentials..."
            rows={3}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
          <p className="text-xs text-ash-grey/60 mt-1">Recommended: 150-160 characters</p>
        </div>

        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Keywords</label>
          <input
            type="text"
            value={settings.keywords}
            onChange={(e) => setSettings(prev => ({ ...prev, keywords: e.target.value }))}
            placeholder="streetwear, t-shirts, oversized, men's fashion"
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
        </div>

        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Default Share Image URL</label>
          <input
            type="url"
            value={settings.default_image}
            onChange={(e) => setSettings(prev => ({ ...prev, default_image: e.target.value }))}
            placeholder="https://..."
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
          <p className="text-xs text-ash-grey/60 mt-1">Image shown when page is shared on social media (1200x630px recommended)</p>
        </div>

        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Organization Description (Schema.org)</label>
          <textarea
            value={settings.organization_description}
            onChange={(e) => setSettings(prev => ({ ...prev, organization_description: e.target.value }))}
            placeholder="Premium men's streetwear brand focused on..."
            rows={2}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          />
        </div>
      </div>

      {/* Social Links */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 space-y-4">
        <h4 className="font-bold uppercase text-sm">Social Media Links (for SEO Schema)</h4>
        <p className="text-xs text-ash-grey">These links are used in structured data for search engines.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Instagram URL</label>
            <input
              type="url"
              value={settings.social_links?.instagram || ''}
              onChange={(e) => updateSocialLink('instagram', e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Facebook URL</label>
            <input
              type="url"
              value={settings.social_links?.facebook || ''}
              onChange={(e) => updateSocialLink('facebook', e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Twitter URL</label>
            <input
              type="url"
              value={settings.social_links?.twitter || ''}
              onChange={(e) => updateSocialLink('twitter', e.target.value)}
              placeholder="https://twitter.com/..."
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">YouTube URL</label>
            <input
              type="url"
              value={settings.social_links?.youtube || ''}
              onChange={(e) => updateSocialLink('youtube', e.target.value)}
              placeholder="https://youtube.com/..."
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
            />
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
        data-testid="save-seo-settings"
      >
        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Save SEO Settings
      </button>
    </div>
  );
};

// ============= Main Store Settings Component =============
const StoreSettings = () => {
  const [activeSection, setActiveSection] = useState('store');

  const sections = [
    { id: 'store', label: 'Store Config', icon: Store },
    { id: 'payment', label: 'Payments', icon: CreditCard },
    { id: 'email', label: 'Emails', icon: Mail },
    { id: 'seo', label: 'SEO', icon: Search },
    { id: 'appearance', label: 'Appearance', icon: Layout },
    { id: 'announcements', label: 'Announcements', icon: Bell }
  ];

  return (
    <div className="space-y-6" data-testid="store-settings">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <Settings className="w-6 h-6" /> Store Settings
          </h2>
          <p className="text-sm text-ash-grey mt-1">Operational configuration for your store</p>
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

      {/* Section Content */}
      {activeSection === 'store' && <StoreConfig />}
      {activeSection === 'payment' && <PaymentSettings />}
      {activeSection === 'email' && <EmailSettings />}
      {activeSection === 'seo' && <SEOSettings />}
      {activeSection === 'appearance' && (
        <div className="space-y-8">
          <div>
            <h3 className="font-bold uppercase mb-4 text-ash-grey">Copyright</h3>
            <CopyrightSettings />
          </div>
          <div>
            <h3 className="font-bold uppercase mb-4 text-ash-grey">Grid Layout</h3>
            <GridSettings />
          </div>
          <div>
            <h3 className="font-bold uppercase mb-4 text-ash-grey">Header</h3>
            <HeaderSettings />
          </div>
        </div>
      )}
      {activeSection === 'announcements' && <AnnouncementSettings />}
    </div>
  );
};

export default StoreSettings;
