import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, X } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// CMS Tab Component - Content Management (Pages, Banners, Sale, Hero SEO)
// NOTE: Logo and Favicon are now in separate "Branding" tab
const CMSTab = () => {
  const [activeSection, setActiveSection] = useState('pages');
  const [pages, setPages] = useState([]);
  const [banners, setBanners] = useState([]);
  const [saleSettings, setSaleSettings] = useState({});
  const [heroSeo, setHeroSeo] = useState({});
  const [editingPage, setEditingPage] = useState(null);
  const [editingBanner, setEditingBanner] = useState(null);
  const [showPageModal, setShowPageModal] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetchPages();
    fetchBanners();
    fetchSaleSettings();
    fetchHeroSeo();
    fetchCategories();
  }, []);

  const fetchPages = async () => {
    try {
      const response = await axios.get(`${API}/admin/cms/pages`);
      setPages(response.data);
    } catch (error) {
      console.error('Failed to fetch pages:', error);
    }
  };

  const fetchBanners = async () => {
    try {
      const response = await axios.get(`${API}/admin/banners`);
      setBanners(response.data);
    } catch (error) {
      console.error('Failed to fetch banners:', error);
    }
  };

  const fetchSaleSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/sale-settings`);
      setSaleSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch sale settings:', error);
    }
  };

  const fetchHeroSeo = async () => {
    try {
      const response = await axios.get(`${API}/admin/hero-seo`);
      setHeroSeo(response.data);
    } catch (error) {
      console.error('Failed to fetch hero SEO:', error);
    }
  };

  const fetchLogoSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/logo-settings`);
      setLogoSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch logo settings:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const savePage = async (pageData) => {
    try {
      if (editingPage) {
        await axios.put(`${API}/admin/cms/pages/${editingPage.id}`, pageData);
        toast.success('Page updated');
      } else {
        await axios.post(`${API}/admin/cms/pages`, pageData);
        toast.success('Page created');
      }
      setShowPageModal(false);
      setEditingPage(null);
      fetchPages();
    } catch (error) {
      toast.error('Failed to save page');
    }
  };

  const deletePage = async (id) => {
    if (!window.confirm('Delete this page?')) return;
    try {
      await axios.delete(`${API}/admin/cms/pages/${id}`);
      toast.success('Page deleted');
      fetchPages();
    } catch (error) {
      toast.error('Failed to delete page');
    }
  };

  const saveBanner = async (bannerData) => {
    try {
      if (editingBanner) {
        await axios.put(`${API}/admin/banners/${editingBanner.id}`, bannerData);
        toast.success('Banner updated');
      } else {
        await axios.post(`${API}/admin/banners`, bannerData);
        toast.success('Banner created');
      }
      setShowBannerModal(false);
      setEditingBanner(null);
      fetchBanners();
    } catch (error) {
      toast.error('Failed to save banner');
    }
  };

  const deleteBanner = async (id) => {
    if (!window.confirm('Delete this banner?')) return;
    try {
      await axios.delete(`${API}/admin/banners/${id}`);
      toast.success('Banner deleted');
      fetchBanners();
    } catch (error) {
      toast.error('Failed to delete banner');
    }
  };

  const saveSaleSettings = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/sale-settings`, saleSettings);
      toast.success('Sale settings saved');
    } catch (error) {
      toast.error('Failed to save sale settings');
    } finally {
      setLoading(false);
    }
  };

  const saveHeroSeo = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/hero-seo`, heroSeo);
      toast.success('Hero SEO saved');
    } catch (error) {
      toast.error('Failed to save hero SEO');
    } finally {
      setLoading(false);
    }
  };

  const saveLogoSettings = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/logo-settings`, logoSettings);
      toast.success('Logo settings saved');
    } catch (error) {
      toast.error('Failed to save logo settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="cms-tab">
      <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Content Management</h2>

      {/* Section Tabs */}
      <div className="flex gap-4 border-b border-ash-grey/20 overflow-x-auto">
        {['pages', 'banners', 'sale', 'hero', 'logo'].map(section => (
          <button key={section} onClick={() => setActiveSection(section)} className={`pb-3 px-2 text-sm uppercase whitespace-nowrap ${activeSection === section ? 'text-bone-white border-b-2 border-bone-white' : 'text-ash-grey'}`}>
            {section === 'hero' ? 'Hero SEO' : section}
          </button>
        ))}
      </div>

      {/* CMS Pages */}
      {activeSection === 'pages' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-ash-grey">Manage your website pages</p>
            <button onClick={() => { setEditingPage(null); setShowPageModal(true); }} className="bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add Page
            </button>
          </div>
          <div className="space-y-3">
            {pages.map(page => (
              <div key={page.id} className="flex items-center justify-between bg-ash-grey/10 border border-ash-grey/20 p-4">
                <div>
                  <p className="font-medium">{page.title}</p>
                  <p className="text-xs text-ash-grey">/{page.slug} • {page.is_published ? '✓ Published' : '○ Draft'}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setEditingPage(page); setShowPageModal(true); }} className="text-ash-grey hover:text-bone-white p-2"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => deletePage(page.id)} className="text-red-400 hover:text-red-300 p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Homepage Banners */}
      {activeSection === 'banners' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-ash-grey">Manage homepage banners</p>
            <button onClick={() => { setEditingBanner(null); setShowBannerModal(true); }} className="bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add Banner
            </button>
          </div>
          <div className="space-y-3">
            {banners.map(banner => (
              <div key={banner.id} className="flex items-center justify-between bg-ash-grey/10 border border-ash-grey/20 p-4">
                <div className="flex items-center gap-4">
                  {banner.image_url && <img src={banner.image_url} alt="" className="w-20 h-12 object-cover" />}
                  <div>
                    <p className="font-medium">{banner.title}</p>
                    <p className="text-xs text-ash-grey">{banner.is_active ? '✓ Active' : '○ Inactive'}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setEditingBanner(banner); setShowBannerModal(true); }} className="text-ash-grey hover:text-bone-white p-2"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => deleteBanner(banner.id)} className="text-red-400 hover:text-red-300 p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
            {banners.length === 0 && <p className="text-sm text-ash-grey">No banners yet.</p>}
          </div>
        </div>
      )}

      {/* Sale Settings */}
      {activeSection === 'sale' && (
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">Global Sale Settings</h3>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={saleSettings.sale_enabled || false} onChange={(e) => setSaleSettings({ ...saleSettings, sale_enabled: e.target.checked })} className="w-4 h-4 accent-bone-white" />
              <span className="text-sm">Sale Active</span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Sale Title</label>
              <input type="text" value={saleSettings.sale_title || ''} onChange={(e) => setSaleSettings({ ...saleSettings, sale_title: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Badge Text</label>
              <input type="text" value={saleSettings.sale_badge_text || ''} onChange={(e) => setSaleSettings({ ...saleSettings, sale_badge_text: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Discount Type</label>
              <select value={saleSettings.default_discount_type || 'percentage'} onChange={(e) => setSaleSettings({ ...saleSettings, default_discount_type: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Discount Value</label>
              <input type="number" value={saleSettings.default_discount_value || 0} onChange={(e) => setSaleSettings({ ...saleSettings, default_discount_value: parseFloat(e.target.value) || 0 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <button onClick={saveSaleSettings} disabled={loading} className="mt-4 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Sale Settings'}
          </button>
        </div>
      )}

      {/* Hero SEO */}
      {activeSection === 'hero' && (
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <h3 className="font-bold text-lg mb-4">Hero Section SEO</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">H1 Text</label>
              <input type="text" value={heroSeo.h1_text || ''} onChange={(e) => setHeroSeo({ ...heroSeo, h1_text: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">H2 Text</label>
              <input type="text" value={heroSeo.h2_text || ''} onChange={(e) => setHeroSeo({ ...heroSeo, h2_text: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">SEO Paragraph</label>
              <textarea value={heroSeo.seo_paragraph || ''} onChange={(e) => setHeroSeo({ ...heroSeo, seo_paragraph: e.target.value })} rows={3} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Linked Categories</label>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <label key={cat.id} className="flex items-center gap-2 cursor-pointer bg-dheet-black/30 px-3 py-2">
                    <input type="checkbox" checked={(heroSeo.linked_categories || []).includes(cat.id)} onChange={(e) => {
                      const linked = heroSeo.linked_categories || [];
                      if (e.target.checked) {
                        setHeroSeo({ ...heroSeo, linked_categories: [...linked, cat.id] });
                      } else {
                        setHeroSeo({ ...heroSeo, linked_categories: linked.filter(id => id !== cat.id) });
                      }
                    }} className="w-4 h-4 accent-bone-white" />
                    <span className="text-sm">{cat.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <button onClick={saveHeroSeo} disabled={loading} className="mt-4 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Hero SEO'}
          </button>
        </div>
      )}

      {/* Logo Settings */}
      {activeSection === 'logo' && (
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <h3 className="font-bold text-lg mb-4">Global Logo & Favicon Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs text-ash-grey uppercase mb-2">Logo URL</label>
              <input type="text" value={logoSettings.logo_url || ''} onChange={(e) => setLogoSettings({ ...logoSettings, logo_url: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              {logoSettings.logo_url && (
                <div className="mt-4 p-4 bg-dheet-black/50 border border-ash-grey/20">
                  <p className="text-xs text-ash-grey uppercase mb-3">Logo Preview</p>
                  <div className="flex items-end gap-8 flex-wrap">
                    <div className="text-center">
                      <img src={logoSettings.logo_url} alt="Desktop Preview" style={{ width: `${logoSettings.header_desktop_width || 120}px` }} className="object-contain mx-auto" />
                      <p className="text-xs text-ash-grey mt-2">Desktop ({logoSettings.header_desktop_width || 120}px)</p>
                    </div>
                    <div className="text-center">
                      <img src={logoSettings.logo_url} alt="Tablet Preview" style={{ width: `${logoSettings.header_tablet_width || 100}px` }} className="object-contain mx-auto" />
                      <p className="text-xs text-ash-grey mt-2">Tablet ({logoSettings.header_tablet_width || 100}px)</p>
                    </div>
                    <div className="text-center">
                      <img src={logoSettings.logo_url} alt="Mobile Preview" style={{ width: `${logoSettings.header_mobile_width || 80}px` }} className="object-contain mx-auto" />
                      <p className="text-xs text-ash-grey mt-2">Mobile ({logoSettings.header_mobile_width || 80}px)</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Favicon URL */}
            <div className="md:col-span-2 lg:col-span-3 border-t border-ash-grey/20 pt-4 mt-2">
              <label className="block text-xs text-ash-grey uppercase mb-2">Favicon URL (Browser Tab Icon)</label>
              <input type="text" value={logoSettings.favicon_url || ''} onChange={(e) => setLogoSettings({ ...logoSettings, favicon_url: e.target.value })} placeholder="https://..." className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              {logoSettings.favicon_url && (
                <div className="mt-2 flex items-center gap-4">
                  <img src={logoSettings.favicon_url} alt="Favicon Preview" className="w-8 h-8 object-contain" />
                  <span className="text-xs text-ash-grey">Favicon preview (32x32)</span>
                </div>
              )}
              <p className="text-xs text-ash-grey/60 mt-2">Note: Favicon changes require a page refresh to take effect</p>
            </div>
            
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Header Desktop Width (px)</label>
              <input type="number" value={logoSettings.header_desktop_width || 120} onChange={(e) => setLogoSettings({ ...logoSettings, header_desktop_width: parseInt(e.target.value) || 120 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Header Tablet Width (px)</label>
              <input type="number" value={logoSettings.header_tablet_width || 100} onChange={(e) => setLogoSettings({ ...logoSettings, header_tablet_width: parseInt(e.target.value) || 100 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Header Mobile Width (px)</label>
              <input type="number" value={logoSettings.header_mobile_width || 80} onChange={(e) => setLogoSettings({ ...logoSettings, header_mobile_width: parseInt(e.target.value) || 80 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Footer Width (px)</label>
              <input type="number" value={logoSettings.footer_width || 100} onChange={(e) => setLogoSettings({ ...logoSettings, footer_width: parseInt(e.target.value) || 100 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">About Page Width (px)</label>
              <input type="number" value={logoSettings.about_page_width || 180} onChange={(e) => setLogoSettings({ ...logoSettings, about_page_width: parseInt(e.target.value) || 180 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Alt Text (SEO)</label>
              <input type="text" value={logoSettings.alt_text || ''} onChange={(e) => setLogoSettings({ ...logoSettings, alt_text: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <button onClick={saveLogoSettings} disabled={loading} className="mt-4 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Logo Settings'}
          </button>
        </div>
      )}

      {/* Page Modal */}
      {showPageModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
              <h2 className="font-syne font-bold text-lg uppercase">{editingPage ? 'Edit Page' : 'Create Page'}</h2>
              <button onClick={() => { setShowPageModal(false); setEditingPage(null); }} className="text-ash-grey hover:text-bone-white"><X className="w-5 h-5" /></button>
            </div>
            <PageForm page={editingPage} onSave={savePage} onClose={() => { setShowPageModal(false); setEditingPage(null); }} />
          </div>
        </div>
      )}

      {/* Banner Modal */}
      {showBannerModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
              <h2 className="font-syne font-bold text-lg uppercase">{editingBanner ? 'Edit Banner' : 'Create Banner'}</h2>
              <button onClick={() => { setShowBannerModal(false); setEditingBanner(null); }} className="text-ash-grey hover:text-bone-white"><X className="w-5 h-5" /></button>
            </div>
            <BannerForm banner={editingBanner} onSave={saveBanner} onClose={() => { setShowBannerModal(false); setEditingBanner(null); }} />
          </div>
        </div>
      )}
    </div>
  );
};

// Page Form Component
const PageForm = ({ page, onSave, onClose }) => {
  const [formData, setFormData] = useState(page || {
    slug: '', title: '', content: '', meta_title: '', meta_description: '', is_published: true, show_in_footer: true
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.slug || !formData.title) {
      toast.error('Slug and title are required');
      return;
    }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Title *</label>
          <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" required />
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Slug *</label>
          <input type="text" value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" required />
        </div>
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Content (HTML)</label>
        <textarea value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} rows={8} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white font-mono" />
      </div>
      <div className="flex gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={formData.is_published} onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })} className="w-4 h-4 accent-bone-white" />
          <span className="text-sm">Published</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={formData.show_in_footer} onChange={(e) => setFormData({ ...formData, show_in_footer: e.target.checked })} className="w-4 h-4 accent-bone-white" />
          <span className="text-sm">Show in Footer</span>
        </label>
      </div>
      <div className="flex gap-3 pt-4">
        <button type="button" onClick={onClose} className="flex-1 border border-ash-grey/20 py-3 text-sm uppercase hover:bg-ash-grey/10">Cancel</button>
        <button type="submit" className="flex-1 bg-bone-white text-dheet-black py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save</button>
      </div>
    </form>
  );
};

// Banner Form Component
const BannerForm = ({ banner, onSave, onClose }) => {
  const [formData, setFormData] = useState(banner || {
    title: '', subtitle: '', image_url: '', mobile_image_url: '', cta_text: '', cta_link: '', is_active: true, display_order: 0
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.image_url) {
      toast.error('Title and image are required');
      return;
    }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Title *</label>
        <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" required />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Subtitle</label>
        <input type="text" value={formData.subtitle} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Image URL *</label>
        <input type="text" value={formData.image_url} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" required />
        {formData.image_url && <img src={formData.image_url} alt="Preview" className="mt-2 w-full h-32 object-cover" />}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">CTA Text</label>
          <input type="text" value={formData.cta_text} onChange={(e) => setFormData({ ...formData, cta_text: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">CTA Link</label>
          <input type="text" value={formData.cta_link} onChange={(e) => setFormData({ ...formData, cta_link: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
        </div>
      </div>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="w-4 h-4 accent-bone-white" />
        <span className="text-sm">Active</span>
      </label>
      <div className="flex gap-3 pt-4">
        <button type="button" onClick={onClose} className="flex-1 border border-ash-grey/20 py-3 text-sm uppercase hover:bg-ash-grey/10">Cancel</button>
        <button type="submit" className="flex-1 bg-bone-white text-dheet-black py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save</button>
      </div>
    </form>
  );
};

export default CMSTab;
