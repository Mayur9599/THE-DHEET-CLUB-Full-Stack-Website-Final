import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Save, X, Plus, Trash2, Upload, LogOut, Lock, Edit2, Package, Image as ImageIcon,
  LayoutDashboard, ShoppingBag, ClipboardList, RotateCcw, Search, Filter, ChevronDown,
  Eye, EyeOff, Copy, TrendingUp, AlertCircle, CheckCircle, Clock, Truck, XCircle,
  Settings, Tag, Ruler, Layers, Users, Phone, Mail, MapPin, Instagram, Facebook,
  ChevronUp, GripVertical, AlertTriangle, Percent, DollarSign, Send, RefreshCw, Link2,
  Shield, Activity, Key, Palette, Home, Type, IndianRupee, Megaphone
} from 'lucide-react';
import CMSTab from '../components/admin/CMSTab';
import GSTCalculator from '../components/admin/GSTCalculator';
import GlobalSearch, { GlobalSearchTrigger } from '../components/admin/GlobalSearch';
import TypographyPanel from '../components/admin/TypographyPanel';
import EnhancedProductModal from '../components/admin/EnhancedProductModal';
import CategoryManagement from '../components/admin/CategoryManagement';
import AccountingTab from '../components/admin/AccountingTab';
import { ExpenseManagement } from '../components/admin/SettingsModules';
// Consolidated components - SINGLE SOURCE OF TRUTH
import UnifiedBrandingTab from '../components/admin/UnifiedBrandingTab';
import CampaignManagement from '../components/admin/CampaignManagement';
import StoreSettings from '../components/admin/StoreSettings';
import DheetHomepageTemplatesV2 from '../components/admin/DheetHomepageTemplatesV2';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Status colors
const ORDER_STATUS_COLORS = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  shipped: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  delivered: 'bg-green-500/20 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30'
};

const RETURN_STATUS_COLORS = {
  requested: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  approved: 'bg-green-500/20 text-green-400 border-green-500/30',
  rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
  refunded: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
};

const AdminPanel = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchOpen, setSearchOpen] = useState(false);
  
  // All data states
  const [dashboardData, setDashboardData] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [brandSettings, setBrandSettings] = useState(null);
  const [storeSettings, setStoreSettings] = useState(null);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  // Filters
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState({ category: '', status: '', stock: '' });
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('');
  const [returnFilter, setReturnFilter] = useState('');
  
  // Modals
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showCategoryManagement, setShowCategoryManagement] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [colorManagerProduct, setColorManagerProduct] = useState(null);
  
  // New product form
  const [newProduct, setNewProduct] = useState({
    name: '', collection: '', category: 'Oversized T-Shirts', categories: [], fit_type: 'Oversized',
    price: 0, mrp: 0, sale_price: null, description: '', fabric: '', gsm: null, fit: '',
    philosophy: '', care: '', sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }, color_variants: [], low_stock_threshold: 5,
    images: [], featured: false, bestseller: false, limited: false,
    new_arrival: false, status: 'active', sku: '', meta_title: '', meta_description: '',
    slug: '', taxable: true, tax_rate: 18, free_shipping: false, weight: null
  });

  // Check for existing admin token
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      verifyToken(token);
    } else {
      setLoading(false);
    }
  }, []);

  const verifyToken = async (token) => {
    try {
      await axios.get(`${API}/admin/verify`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setIsAuthenticated(true);
      fetchAllData();
    } catch (error) {
      localStorage.removeItem('adminToken');
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const response = await axios.post(`${API}/admin/login`, { password });
      localStorage.setItem('adminToken', response.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
      setIsAuthenticated(true);
      toast.success('Admin login successful');
      fetchAllData();
    } catch (error) {
      toast.error('Invalid admin password');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    delete axios.defaults.headers.common['Authorization'];
    setIsAuthenticated(false);
    toast.success('Logged out');
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchDashboard(),
        fetchProducts(),
        fetchCategories(),
        fetchCollections(),
        fetchSizes(),
        fetchOrders(),
        fetchReturns(),
        fetchCoupons(),
        fetchBrandSettings(),
        fetchStoreSettings(),
        fetchDeliveryPartners()
      ]);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/admin/dashboard`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (productSearch) params.append('search', productSearch);
      if (productFilter.category) params.append('category', productFilter.category);
      if (productFilter.status) params.append('status', productFilter.status);
      if (productFilter.stock) params.append('stock_filter', productFilter.stock);
      const response = await axios.get(`${API}/admin/products?${params}`);
      setProducts(response.data);
    } catch (error) {
      toast.error('Failed to load products');
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/admin/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchCollections = async () => {
    try {
      const response = await axios.get(`${API}/admin/collections`);
      setCollections(response.data);
    } catch (error) {
      console.error('Failed to fetch collections:', error);
    }
  };

  const fetchSizes = async () => {
    try {
      const response = await axios.get(`${API}/admin/sizes`);
      setSizes(response.data);
    } catch (error) {
      console.error('Failed to fetch sizes:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams();
      if (orderSearch) params.append('search', orderSearch);
      if (orderFilter) params.append('status', orderFilter);
      const response = await axios.get(`${API}/admin/orders?${params}`);
      setOrders(response.data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    }
  };

  const fetchReturns = async () => {
    try {
      const params = new URLSearchParams();
      if (returnFilter) params.append('status', returnFilter);
      const response = await axios.get(`${API}/admin/returns?${params}`);
      setReturns(response.data);
    } catch (error) {
      console.error('Failed to fetch returns:', error);
    }
  };

  const fetchCoupons = async () => {
    try {
      const response = await axios.get(`${API}/admin/coupons`);
      setCoupons(response.data);
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
    }
  };

  const fetchBrandSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/brand-settings`);
      setBrandSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch brand settings:', error);
    }
  };

  const fetchStoreSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/settings`);
      setStoreSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch store settings:', error);
    }
  };

  const fetchDeliveryPartners = async () => {
    try {
      const response = await axios.get(`${API}/admin/delivery-partners`);
      setDeliveryPartners(response.data);
    } catch (error) {
      console.error('Failed to fetch delivery partners:', error);
    }
  };

  // Image upload handler
  const handleImageUpload = async (e, productId = null) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be less than 10MB');
      return;
    }
    setUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await axios.post(`${API}/admin/upload-image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
          const updatedImages = [...(product.images || []), response.data.url];
          await handleUpdateProduct(productId, { images: updatedImages });
        }
      } else {
        setNewProduct(prev => ({ ...prev, images: [...prev.images, response.data.url] }));
      }
      toast.success('Image uploaded');
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  // Product handlers
  const handleUpdateProduct = async (productId, updates) => {
    try {
      await axios.put(`${API}/admin/products/${productId}`, updates);
      toast.success('Product updated');
      fetchProducts();
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to update product');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await axios.delete(`${API}/admin/products/${productId}`);
      toast.success('Product deleted');
      fetchProducts();
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to delete product');
    }
  };

  const handleDuplicateProduct = async (productId) => {
    try {
      await axios.post(`${API}/admin/products/${productId}/duplicate`);
      toast.success('Product duplicated');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to duplicate product');
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) {
      toast.error('Name and price are required');
      return;
    }
    try {
      await axios.post(`${API}/admin/products`, newProduct);
      toast.success('Product created');
      setShowAddProduct(false);
      resetNewProduct();
      fetchProducts();
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to create product');
    }
  };

  const resetNewProduct = () => {
    setNewProduct({
      name: '', collection: '', category: 'Oversized T-Shirts', fit_type: 'Oversized',
      price: 0, mrp: 0, sale_price: null, description: '', fabric: '', gsm: null, fit: '',
      philosophy: '', care: '', sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      stock: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }, low_stock_threshold: 5,
      images: [], color_variants: [], featured: false, bestseller: false, limited: false,
      new_arrival: false, status: 'active', sku: '', meta_title: '', meta_description: '',
      slug: '', taxable: true, tax_rate: 18, free_shipping: false, weight: null
    });
  };

  // Order handlers
  const handleUpdateOrderStatus = async (orderId, status, tracking = {}) => {
    try {
      await axios.put(`${API}/admin/orders/${orderId}`, { status, ...tracking });
      toast.success('Order updated');
      fetchOrders();
      fetchDashboard();
      setSelectedOrder(null);
    } catch (error) {
      toast.error('Failed to update order');
    }
  };

  // Return handlers
  const handleUpdateReturnStatus = async (returnId, status, restoreStock = true, notes = '') => {
    try {
      await axios.put(`${API}/admin/returns/${returnId}`, { status, restore_stock: restoreStock, admin_notes: notes });
      toast.success('Return updated' + (status === 'approved' && restoreStock ? ' - Stock restored' : ''));
      fetchReturns();
      fetchProducts();
      fetchDashboard();
      setSelectedReturn(null);
    } catch (error) {
      toast.error('Failed to update return');
    }
  };

  // Category handlers
  const handleSaveCategory = async (data) => {
    try {
      if (editingItem) {
        await axios.put(`${API}/admin/categories/${editingItem.id}`, data);
        toast.success('Category updated');
      } else {
        await axios.post(`${API}/admin/categories`, data);
        toast.success('Category created');
      }
      fetchCategories();
      setShowCategoryModal(false);
      setEditingItem(null);
    } catch (error) {
      toast.error('Failed to save category');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await axios.delete(`${API}/admin/categories/${id}`);
      toast.success('Category deleted');
      fetchCategories();
    } catch (error) {
      toast.error('Failed to delete category');
    }
  };

  // Collection handlers
  const handleSaveCollection = async (data) => {
    try {
      if (editingItem) {
        await axios.put(`${API}/admin/collections/${editingItem.id}`, data);
        toast.success('Collection updated');
      } else {
        await axios.post(`${API}/admin/collections`, data);
        toast.success('Collection created');
      }
      fetchCollections();
      setShowCollectionModal(false);
      setEditingItem(null);
    } catch (error) {
      toast.error('Failed to save collection');
    }
  };

  // Size handlers
  const handleSaveSize = async (data) => {
    try {
      if (editingItem) {
        await axios.put(`${API}/admin/sizes/${editingItem.id}`, data);
        toast.success('Size updated');
      } else {
        await axios.post(`${API}/admin/sizes`, data);
        toast.success('Size created');
      }
      fetchSizes();
      setShowSizeModal(false);
      setEditingItem(null);
    } catch (error) {
      toast.error('Failed to save size');
    }
  };

  // Coupon handlers
  const handleSaveCoupon = async (data) => {
    try {
      if (editingItem) {
        await axios.put(`${API}/admin/coupons/${editingItem.id}`, data);
        toast.success('Coupon updated');
      } else {
        await axios.post(`${API}/admin/coupons`, data);
        toast.success('Coupon created');
      }
      fetchCoupons();
      setShowCouponModal(false);
      setEditingItem(null);
    } catch (error) {
      toast.error('Failed to save coupon');
    }
  };

  // Brand settings handler
  const handleSaveBrandSettings = async (data) => {
    try {
      await axios.put(`${API}/admin/brand-settings`, data);
      toast.success('Brand settings updated');
      fetchBrandSettings();
    } catch (error) {
      toast.error('Failed to update brand settings');
    }
  };

  // Store settings handler
  const handleSaveStoreSettings = async (data) => {
    try {
      await axios.put(`${API}/admin/settings`, data);
      toast.success('Store settings updated');
      fetchStoreSettings();
    } catch (error) {
      toast.error('Failed to update store settings');
    }
  };

  // Keyboard shortcut for global search - must be before any returns
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Listen for admin navigation events from global search
  useEffect(() => {
    const handleAdminNavigate = (e) => {
      const { tab, section } = e.detail;
      if (tab) setActiveTab(tab);
    };
    window.addEventListener('adminNavigate', handleAdminNavigate);
    return () => window.removeEventListener('adminNavigate', handleAdminNavigate);
  }, []);

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-dheet-black flex items-center justify-center px-4 py-32" data-testid="admin-login-screen">
        <div className="w-full max-w-md">
          <div className="text-center mb-12">
            <Lock className="w-16 h-16 mx-auto mb-6 text-bone-white" />
            <h1 className="font-syne font-bold text-3xl uppercase tracking-tight mb-2 text-bone-white">Admin Panel</h1>
            <p className="text-sm text-ash-grey uppercase tracking-widest">THE DHEET CLUB</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-6" data-testid="admin-login-form">
            <input
              type="password"
              placeholder="ADMIN PASSWORD"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-bone-white"
              data-testid="admin-password-input"
            />
            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-bone-white text-dheet-black px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all disabled:opacity-50"
              data-testid="admin-login-button"
            >
              {loginLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dheet-black flex items-center justify-center">
        <div className="animate-pulse text-bone-white">Loading...</div>
      </div>
    );
  }

  // Navigation tabs - CLEAN, NO DUPLICATES
  // Homepage Manager is THE SINGLE SOURCE OF TRUTH for frontend homepage
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: ShoppingBag },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'returns', label: 'Returns', icon: RotateCcw },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { id: 'delivery', label: 'Delivery', icon: Truck },
    { id: 'expenses', label: 'Financial Overview', icon: DollarSign },
    { id: 'accounting', label: 'GST & Accounting', icon: IndianRupee },
    { id: 'homepage', label: 'Homepage', icon: Home },
    { id: 'cms', label: 'CMS', icon: Layers },
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'typography', label: 'Typography', icon: Type },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-dheet-black text-bone-white pb-20 md:pb-8" data-testid="admin-panel">
      {/* Global Search Modal */}
      <GlobalSearch isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Top Header - Desktop */}
      <div className="hidden md:flex items-center justify-between px-6 py-4 border-b border-ash-grey/20">
        <h1 className="font-syne font-bold text-2xl uppercase tracking-tight">Admin Panel</h1>
        <div className="flex items-center gap-4">
          <GlobalSearchTrigger onClick={() => setSearchOpen(true)} />
          <button onClick={handleLogout} className="flex items-center gap-2 text-ash-grey hover:text-bone-white transition-colors text-sm" data-testid="admin-logout-button">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden md:flex border-b border-ash-grey/20 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id ? 'text-bone-white border-b-2 border-bone-white' : 'text-ash-grey hover:text-bone-white'
            }`}
            data-testid={`tab-${tab.id}`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="p-4 md:p-6">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <DashboardTab data={dashboardData} />
        )}

        {/* Products Tab */}
        {activeTab === 'products' && !showCategoryManagement && (
          <ProductsTab
            products={products}
            categories={categories}
            sizes={sizes}
            productSearch={productSearch}
            setProductSearch={setProductSearch}
            productFilter={productFilter}
            setProductFilter={setProductFilter}
            fetchProducts={fetchProducts}
            onAdd={() => setShowAddProduct(true)}
            onUpdate={handleUpdateProduct}
            onDelete={handleDeleteProduct}
            onDuplicate={handleDuplicateProduct}
            onImageUpload={handleImageUpload}
            uploadingImage={uploadingImage}
            onManageCategories={() => setShowCategoryManagement(true)}
            onManageSizes={() => setShowSizeModal(true)}
            onOpenColorManager={(product) => setColorManagerProduct(product)}
          />
        )}

        {/* Category Management View */}
        {activeTab === 'products' && showCategoryManagement && (
          <div className="space-y-4">
            <button 
              onClick={() => setShowCategoryManagement(false)}
              className="flex items-center gap-2 text-ash-grey hover:text-bone-white text-sm"
            >
              ← Back to Products
            </button>
            <CategoryManagement token={localStorage.getItem('adminToken')} />
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <OrdersTab
            orders={orders}
            orderSearch={orderSearch}
            setOrderSearch={setOrderSearch}
            orderFilter={orderFilter}
            setOrderFilter={setOrderFilter}
            fetchOrders={fetchOrders}
            onSelectOrder={setSelectedOrder}
          />
        )}

        {/* Returns Tab */}
        {activeTab === 'returns' && (
          <ReturnsTab
            returns={returns}
            returnFilter={returnFilter}
            setReturnFilter={setReturnFilter}
            fetchReturns={fetchReturns}
            onUpdateStatus={handleUpdateReturnStatus}
          />
        )}

        {/* Campaigns Tab - Discount Coupons & QR Campaigns */}
        {activeTab === 'campaigns' && (
          <CampaignManagement
            token={localStorage.getItem('adminToken')}
            onEditCoupon={(coupon) => { setEditingItem(coupon); setShowCouponModal(true); }}
            onAddCoupon={() => { setEditingItem(null); setShowCouponModal(true); }}
          />
        )}

        {/* Delivery Partners Tab */}
        {activeTab === 'delivery' && (
          <DeliveryPartnersTab />
        )}

        {/* Financial Overview Tab */}
        {activeTab === 'expenses' && (
          <ExpenseManagement />
        )}

        {/* GST & Accounting Tab */}
        {activeTab === 'accounting' && (
          <AccountingTab token={localStorage.getItem('adminToken')} />
        )}

        {/* Homepage Tab - SINGLE SOURCE OF TRUTH for frontend homepage */}
        {activeTab === 'homepage' && (
          <DheetHomepageTemplatesV2 token={localStorage.getItem('adminToken')} />
        )}

        {/* CMS Tab */}
        {activeTab === 'cms' && (
          <CMSTab />
        )}

        {/* Branding Tab - SINGLE SOURCE for all brand assets */}
        {activeTab === 'branding' && (
          <UnifiedBrandingTab />
        )}

        {/* Typography Tab */}
        {activeTab === 'typography' && (
          <TypographyPanel />
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <SecurityTab />
        )}

        {/* Settings Tab - Store operations only (no branding) */}
        {activeTab === 'settings' && (
          <StoreSettings />
        )}
      </div>

      {/* Mobile Header with Search */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-ash-grey/20">
        <h1 className="font-syne font-bold text-lg uppercase">Admin</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2 hover:bg-ash-grey/20 transition-colors"
            data-testid="mobile-search-trigger"
          >
            <Search className="w-5 h-5 text-ash-grey" />
          </button>
          <button onClick={handleLogout} className="p-2 text-ash-grey hover:text-bone-white">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* GST Calculator Widget */}
      <GSTCalculator />

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-dheet-black border-t border-ash-grey/20 flex justify-around py-2 z-50">
        {tabs.slice(0, 6).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center py-2 px-2 ${activeTab === tab.id ? 'text-bone-white' : 'text-ash-grey'}`}
            data-testid={`mobile-tab-${tab.id}`}
          >
            <tab.icon className="w-5 h-5 mb-1" />
            <span className="text-[10px]">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Modals */}
      {showAddProduct && (
        <EnhancedProductModal
          product={newProduct}
          setProduct={setNewProduct}
          categories={categories}
          sizes={sizes}
          onSubmit={handleCreateProduct}
          onClose={() => { setShowAddProduct(false); resetNewProduct(); }}
          onImageUpload={handleImageUpload}
          uploadingImage={uploadingImage}
          isEdit={false}
        />
      )}

      {showCategoryModal && (
        <CategoryModal
          category={editingItem}
          sizes={sizes}
          onSave={handleSaveCategory}
          onClose={() => { setShowCategoryModal(false); setEditingItem(null); }}
        />
      )}

      {showCollectionModal && (
        <CollectionModal
          collection={editingItem}
          onSave={handleSaveCollection}
          onClose={() => { setShowCollectionModal(false); setEditingItem(null); }}
        />
      )}

      {showSizeModal && (
        <SizeModal
          size={editingItem}
          onSave={handleSaveSize}
          onClose={() => { setShowSizeModal(false); setEditingItem(null); }}
        />
      )}

      {showCouponModal && (
        <CouponModal
          coupon={editingItem}
          onSave={handleSaveCoupon}
          onClose={() => { setShowCouponModal(false); setEditingItem(null); }}
        />
      )}

      {/* Color Manager Modal */}
      {colorManagerProduct && (
        <ColorManagerModal
          product={colorManagerProduct}
          sizes={sizes.filter(s => s.is_active).map(s => s.name)}
          onSave={(colorVariants) => {
            handleUpdateProduct(colorManagerProduct.id, { color_variants: colorVariants });
            setColorManagerProduct(null);
          }}
          onClose={() => setColorManagerProduct(null)}
        />
      )}

      {selectedOrder && (
        <OrderModal
          order={selectedOrder}
          deliveryPartners={deliveryPartners}
          onUpdate={handleUpdateOrderStatus}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
};

// ============= Dashboard Tab =============
const DashboardTab = ({ data }) => {
  if (!data) return <div className="text-center py-16 text-ash-grey">Loading dashboard...</div>;

  return (
    <div className="space-y-6" data-testid="dashboard-tab">
      <h2 className="font-syne font-bold text-xl md:text-2xl uppercase mb-6">Dashboard Overview</h2>
      
      {/* Revenue Stats - Top Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Total Revenue" value={`₹${data.total_revenue?.toLocaleString() || 0}`} highlight />
        <StatCard icon={TrendingUp} label="This Month" value={`₹${data.month_revenue?.toLocaleString() || 0}`} sub={`${data.month_orders || 0} orders`} />
        <StatCard icon={TrendingUp} label="This Week" value={`₹${data.week_revenue?.toLocaleString() || 0}`} sub={`${data.week_orders || 0} orders`} />
        <StatCard icon={TrendingUp} label="Today" value={`₹${data.today_revenue?.toLocaleString() || 0}`} sub={`${data.today_orders || 0} orders`} />
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={ShoppingBag} label="Products" value={data.total_products} />
        <StatCard icon={Package} label="Total Stock" value={data.total_stock} alert={data.out_of_stock > 0 ? `${data.out_of_stock} out of stock` : null} />
        <StatCard icon={ClipboardList} label="Total Orders" value={data.total_orders} alert={data.pending_orders > 0 ? `${data.pending_orders} pending` : null} alertType="warning" />
        <StatCard icon={Users} label="Customers" value={data.total_customers || 0} />
      </div>

      {/* Order Status Breakdown */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <h3 className="font-syne font-bold text-lg uppercase mb-4">Order Status Breakdown</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center p-4 bg-yellow-500/10 border border-yellow-500/30">
            <p className="text-2xl font-bold text-yellow-400">{data.pending_orders || 0}</p>
            <p className="text-xs text-ash-grey uppercase">Pending</p>
          </div>
          <div className="text-center p-4 bg-blue-500/10 border border-blue-500/30">
            <p className="text-2xl font-bold text-blue-400">{data.confirmed_orders || 0}</p>
            <p className="text-xs text-ash-grey uppercase">Confirmed</p>
          </div>
          <div className="text-center p-4 bg-purple-500/10 border border-purple-500/30">
            <p className="text-2xl font-bold text-purple-400">{data.shipped_orders || 0}</p>
            <p className="text-xs text-ash-grey uppercase">Shipped</p>
          </div>
          <div className="text-center p-4 bg-green-500/10 border border-green-500/30">
            <p className="text-2xl font-bold text-green-400">{data.delivered_orders || 0}</p>
            <p className="text-xs text-ash-grey uppercase">Delivered</p>
          </div>
          <div className="text-center p-4 bg-red-500/10 border border-red-500/30">
            <p className="text-2xl font-bold text-red-400">{data.cancelled_orders || 0}</p>
            <p className="text-xs text-ash-grey uppercase">Cancelled</p>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase mb-1">Avg Order Value</p>
          <p className="font-syne font-bold text-xl">₹{data.avg_order_value?.toLocaleString() || 0}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase mb-1">Total Discounts</p>
          <p className="font-syne font-bold text-xl">₹{data.total_discount?.toLocaleString() || 0}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase mb-1">Prepaid Orders</p>
          <p className="font-syne font-bold text-xl">{data.prepaid_orders || 0}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase mb-1">COD Orders</p>
          <p className="font-syne font-bold text-xl">{data.cod_orders || 0}</p>
        </div>
      </div>

      {/* Alerts */}
      {data.low_stock > 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <span className="text-sm">{data.low_stock} products have low stock</span>
        </div>
      )}

      {data.pending_returns > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/30 p-4 flex items-center gap-3">
          <RotateCcw className="w-5 h-5 text-orange-400" />
          <span className="text-sm">{data.pending_returns} return requests pending</span>
        </div>
      )}

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Selling Products */}
        {data.top_selling?.length > 0 && (
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-syne font-bold text-lg uppercase mb-4">Top Selling Products</h3>
            <div className="space-y-3">
              {data.top_selling.map((p, idx) => (
                <div key={p.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-bone-white text-dheet-black flex items-center justify-center text-xs font-bold">{idx + 1}</span>
                    <span className="text-sm">{p.name}</span>
                  </div>
                  <span className="text-sm font-bold text-green-400">{p.sold} sold</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Low Stock Products */}
        {data.low_stock_products?.length > 0 && (
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-syne font-bold text-lg uppercase mb-4">Low Stock Alert</h3>
            <div className="space-y-3">
              {data.low_stock_products.map(p => (
                <div key={p.id} className="flex items-center justify-between bg-yellow-500/10 border border-yellow-500/30 p-3">
                  <span className="text-sm">{p.name}</span>
                  <span className="text-yellow-400 font-bold">{p.stock} left</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Orders */}
      {data.recent_orders?.length > 0 && (
        <div>
          <h3 className="font-syne font-bold text-lg uppercase mb-4">Recent Orders</h3>
          <div className="space-y-2">
            {data.recent_orders.slice(0, 5).map(order => (
              <div key={order.id} className="bg-ash-grey/10 border border-ash-grey/20 p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{order.id}</p>
                  <p className="text-xs text-ash-grey">{order.address?.full_name}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">₹{order.total_amount}</p>
                  <span className={`text-xs px-2 py-1 border ${ORDER_STATUS_COLORS[order.status] || 'bg-ash-grey/20'}`}>
                    {order.status?.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, alert, alertType = 'error', sub, highlight }) => (
  <div className={`border p-4 md:p-6 ${highlight ? 'bg-bone-white/10 border-bone-white/30' : 'bg-ash-grey/10 border-ash-grey/20'}`}>
    <div className="flex items-center gap-3 mb-2">
      <Icon className="w-5 h-5 text-ash-grey" />
      <span className="text-xs text-ash-grey uppercase tracking-wider">{label}</span>
    </div>
    <p className={`font-syne font-bold ${highlight ? 'text-3xl md:text-4xl' : 'text-2xl md:text-3xl'}`}>{value}</p>
    {sub && <p className="text-xs text-ash-grey mt-1">{sub}</p>}
    {alert && (
      <p className={`text-xs mt-1 ${alertType === 'warning' ? 'text-yellow-400' : 'text-red-400'}`}>{alert}</p>
    )}
  </div>
);

// ============= Products Tab =============
const ProductsTab = ({ products, categories, sizes, productSearch, setProductSearch, productFilter, setProductFilter, fetchProducts, onAdd, onUpdate, onDelete, onDuplicate, onImageUpload, uploadingImage, onManageCategories, onManageSizes, onOpenColorManager }) => {
  return (
    <div className="space-y-6" data-testid="products-tab">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Products</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={onManageSizes} className="flex items-center gap-2 border border-ash-grey/30 text-bone-white px-3 py-2 text-xs font-bold uppercase hover:bg-ash-grey/10">
            <Ruler className="w-4 h-4" /> Sizes
          </button>
          <button onClick={onManageCategories} className="flex items-center gap-2 border border-ash-grey/30 text-bone-white px-3 py-2 text-xs font-bold uppercase hover:bg-ash-grey/10">
            <Layers className="w-4 h-4" /> Categories
          </button>
          <button onClick={onAdd} className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase hover:bg-sand-beige" data-testid="add-product-button">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
          <input
            type="text"
            placeholder="Search products..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none"
          />
        </div>
        <select value={productFilter.category} onChange={(e) => { setProductFilter({...productFilter, category: e.target.value}); }} className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
          <option value="">All Categories</option>
          {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
        </select>
        <select value={productFilter.status} onChange={(e) => { setProductFilter({...productFilter, status: e.target.value}); }} className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
          <option value="">All Status</option>
          <option value="active">Live</option>
          <option value="hidden">Hidden</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
        <select value={productFilter.stock} onChange={(e) => { setProductFilter({...productFilter, stock: e.target.value}); }} className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
          <option value="">All Stock</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
        <button onClick={fetchProducts} className="bg-bone-white text-dheet-black px-4 py-3 text-xs font-bold uppercase">Filter</button>
      </div>

      {/* Products List */}
      <div className="space-y-4">
        {products.length === 0 ? (
          <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
            <Package className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
            <p className="text-ash-grey mb-4">No products found</p>
            <button onClick={onAdd} className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-xs font-bold uppercase">
              <Plus className="w-4 h-4" /> Add First Product
            </button>
          </div>
        ) : (
          products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categories={categories}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onImageUpload={onImageUpload}
              uploadingImage={uploadingImage}
              onOpenColorManager={onOpenColorManager}
            />
          ))
        )}
      </div>
    </div>
  );
};

const ProductCard = ({ product, categories, onUpdate, onDelete, onDuplicate, onImageUpload, uploadingImage, onOpenColorManager }) => {
  // Calculate total stock including color variants
  const calculateTotalStock = () => {
    if (product.color_variants && product.color_variants.length > 0) {
      return product.color_variants.reduce((total, variant) => {
        return total + Object.values(variant.stock || {}).reduce((a, b) => a + b, 0);
      }, 0);
    }
    return product.total_stock || sum(Object.values(product.stock || {}));
  };
  
  const totalStock = calculateTotalStock();
  const hasColorVariants = product.color_variants && product.color_variants.length > 0;
  const productCategories = product.categories || (product.category ? [product.category] : []);
  
  return (
    <div className={`border ${product.low_stock_warning ? 'border-yellow-500/50' : 'border-ash-grey/20'} bg-ash-grey/5 p-4`} data-testid={`product-${product.id}`}>
      {product.low_stock_warning && (
        <div className="flex items-center gap-2 text-yellow-400 text-xs mb-3 pb-3 border-b border-yellow-500/30">
          <AlertTriangle className="w-4 h-4" /> Low stock warning
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Images */}
        <div className="md:col-span-2">
          <div className="flex gap-2 flex-wrap">
            {product.images?.slice(0, 2).map((img, idx) => (
              <div key={idx} className="relative w-16 h-20 bg-ash-grey/20 group">
                <img src={img} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => {
                    const newImages = product.images.filter((_, i) => i !== idx);
                    onUpdate(product.id, { images: newImages });
                  }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <label className="w-16 h-20 border border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-bone-white">
              <Upload className="w-4 h-4 text-ash-grey" />
              <input type="file" accept="image/*" onChange={(e) => onImageUpload(e, product.id)} className="hidden" disabled={uploadingImage} />
            </label>
          </div>
          
          {/* Color Swatches Display */}
          {hasColorVariants && (
            <div className="mt-2">
              <p className="text-xs text-ash-grey mb-1">Colors:</p>
              <div className="flex flex-wrap gap-1">
                {product.color_variants.slice(0, 5).map((variant, idx) => (
                  <div
                    key={idx}
                    className="w-5 h-5 rounded-full border border-ash-grey/30"
                    style={{ backgroundColor: variant.hex || '#000' }}
                    title={`${variant.name} (${Object.values(variant.stock || {}).reduce((a, b) => a + b, 0)} units)`}
                  />
                ))}
                {product.color_variants.length > 5 && (
                  <span className="text-xs text-ash-grey">+{product.color_variants.length - 5}</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="md:col-span-4">
          <input
            type="text"
            defaultValue={product.name}
            onBlur={(e) => onUpdate(product.id, { name: e.target.value })}
            className="font-syne font-bold text-lg bg-transparent border-b border-transparent hover:border-ash-grey/30 focus:border-bone-white w-full focus:outline-none mb-2"
          />
          <div className="flex items-center gap-2 mb-2">
            <span className="text-ash-grey text-xs">SKU:</span>
            <input type="text" defaultValue={product.sku || product.id} onBlur={(e) => onUpdate(product.id, { sku: e.target.value })} className="text-xs bg-transparent border-b border-transparent hover:border-ash-grey/30 focus:border-bone-white focus:outline-none" />
          </div>
          
          {/* Multi-Category Display */}
          <div className="mb-2">
            <p className="text-xs text-ash-grey mb-1">Categories:</p>
            <div className="flex flex-wrap gap-1">
              {productCategories.map((cat, idx) => (
                <span 
                  key={idx} 
                  className="bg-bone-white/10 text-bone-white text-xs px-2 py-0.5 rounded cursor-pointer hover:bg-bone-white/20"
                  onClick={() => {
                    const newCats = productCategories.filter(c => c !== cat);
                    onUpdate(product.id, { categories: newCats, category: newCats[0] || '' });
                  }}
                  title="Click to remove"
                >
                  {cat} ×
                </span>
              ))}
              <select 
                value="" 
                onChange={(e) => {
                  if (e.target.value && !productCategories.includes(e.target.value)) {
                    const newCats = [...productCategories, e.target.value];
                    onUpdate(product.id, { categories: newCats, category: newCats[0] });
                  }
                  e.target.value = '';
                }} 
                className="bg-ash-grey/10 border border-ash-grey/20 px-2 py-0.5 text-xs text-bone-white"
              >
                <option value="">+ Add</option>
                {categories.filter(cat => !productCategories.includes(cat.name)).map(cat => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>
          
          <textarea defaultValue={product.description || ''} onBlur={(e) => onUpdate(product.id, { description: e.target.value })} placeholder="Description..." rows={2} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white placeholder:text-ash-grey" />
        </div>

        {/* Price & Status */}
        <div className="md:col-span-2">
          <div className="flex items-center gap-1 mb-2">
            <span className="text-ash-grey">₹</span>
            <input type="number" defaultValue={product.price} onBlur={(e) => onUpdate(product.id, { price: parseInt(e.target.value) })} className="w-20 bg-transparent border-b border-ash-grey/30 px-1 py-1 text-lg font-bold focus:border-bone-white focus:outline-none" />
          </div>
          <div className="flex items-center gap-2 mb-2 text-xs">
            <span className="text-ash-grey">MRP:</span>
            <input type="number" defaultValue={product.mrp || ''} onBlur={(e) => onUpdate(product.id, { mrp: parseInt(e.target.value) || null })} placeholder="MRP" className="w-16 bg-ash-grey/10 px-2 py-1 text-bone-white" />
          </div>
          <select value={product.status || 'active'} onChange={(e) => onUpdate(product.id, { status: e.target.value })} className={`w-full text-xs px-3 py-2 border font-bold uppercase ${
            product.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
            product.status === 'hidden' ? 'bg-ash-grey/20 text-ash-grey border-ash-grey/30' :
            'bg-red-500/20 text-red-400 border-red-500/30'
          }`}>
            <option value="active">Live</option>
            <option value="hidden">Hidden</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <div className="flex flex-wrap gap-2 mt-2">
            <label className="flex items-center gap-1 text-xs cursor-pointer">
              <input type="checkbox" checked={product.featured || false} onChange={(e) => onUpdate(product.id, { featured: e.target.checked })} className="w-3 h-3 accent-bone-white" /> Featured
            </label>
            <label className="flex items-center gap-1 text-xs cursor-pointer">
              <input type="checkbox" checked={product.bestseller || false} onChange={(e) => onUpdate(product.id, { bestseller: e.target.checked })} className="w-3 h-3 accent-bone-white" /> Bestseller
            </label>
            <label className="flex items-center gap-1 text-xs cursor-pointer">
              <input type="checkbox" checked={product.new_arrival || false} onChange={(e) => onUpdate(product.id, { new_arrival: e.target.checked })} className="w-3 h-3 accent-bone-white" /> New
            </label>
          </div>
        </div>

        {/* Stock - Show differently for color variants */}
        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-ash-grey uppercase">
              Stock ({totalStock})
              {hasColorVariants && <span className="ml-1 text-blue-400">• {product.color_variants.length} colors</span>}
            </p>
          </div>
          
          {hasColorVariants ? (
            <div className="space-y-1">
              {product.color_variants.slice(0, 3).map((variant, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: variant.hex }} />
                  <span className="text-ash-grey">{variant.name}:</span>
                  <span className="text-bone-white">{Object.values(variant.stock || {}).reduce((a, b) => a + b, 0)}</span>
                </div>
              ))}
              {product.color_variants.length > 3 && (
                <p className="text-xs text-ash-grey">+{product.color_variants.length - 3} more colors</p>
              )}
              <button
                onClick={() => onOpenColorManager && onOpenColorManager(product)}
                className="mt-2 text-xs text-blue-400 hover:text-blue-300 underline"
              >
                Manage Colors & Stock
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-5 gap-1">
                {(product.sizes || ['S', 'M', 'L', 'XL', 'XXL']).map((size) => (
                  <div key={size} className="text-center">
                    <p className="text-xs text-ash-grey mb-1">{size}</p>
                    <input
                      type="number"
                      defaultValue={product.stock?.[size] || 0}
                      onBlur={(e) => onUpdate(product.id, { stock: { ...product.stock, [size]: parseInt(e.target.value) || 0 } })}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-1 py-1 text-xs text-center"
                    />
                  </div>
                ))}
              </div>
              <button
                onClick={() => onOpenColorManager && onOpenColorManager(product)}
                className="mt-2 text-xs text-blue-400 hover:text-blue-300"
              >
                + Add Color Variants
              </button>
            </>
          )}
          <div className="mt-2 text-xs flex items-center gap-2">
            <span className="text-ash-grey">Low stock at:</span>
            <input type="number" defaultValue={product.low_stock_threshold || 5} onBlur={(e) => onUpdate(product.id, { low_stock_threshold: parseInt(e.target.value) || 5 })} className="w-12 bg-ash-grey/10 px-2 py-1 text-center" />
          </div>
        </div>

        {/* Actions */}
        <div className="md:col-span-2 flex md:flex-col gap-2 justify-end">
          <button onClick={() => onDuplicate(product.id)} className="flex items-center justify-center gap-1 border border-ash-grey/30 text-ash-grey px-3 py-2 text-xs hover:border-bone-white hover:text-bone-white" title="Duplicate">
            <Copy className="w-4 h-4" /> <span className="hidden md:inline">Duplicate</span>
          </button>
          <button onClick={() => onDelete(product.id)} className="flex items-center justify-center gap-1 border border-red-500/30 text-red-400 px-3 py-2 text-xs hover:bg-red-500/20" title="Delete">
            <Trash2 className="w-4 h-4" /> <span className="hidden md:inline">Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= Orders Tab =============
const OrdersTab = ({ orders, orderSearch, setOrderSearch, orderFilter, setOrderFilter, fetchOrders, onSelectOrder }) => (
  <div className="space-y-6" data-testid="orders-tab">
    <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Orders</h2>
    
    <div className="flex flex-col md:flex-row gap-4">
      <div className="flex-1 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
        <input type="text" placeholder="Search by order ID, name, phone..." value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchOrders()} className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-4 py-3 text-sm text-bone-white placeholder:text-ash-grey" />
      </div>
      <select value={orderFilter} onChange={(e) => { setOrderFilter(e.target.value); fetchOrders(); }} className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
        <option value="">All Status</option>
        <option value="pending">Pending</option>
        <option value="confirmed">Confirmed</option>
        <option value="shipped">Shipped</option>
        <option value="delivered">Delivered</option>
        <option value="cancelled">Cancelled</option>
      </select>
    </div>

    <div className="space-y-4">
      {orders.length === 0 ? (
        <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
          <ClipboardList className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
          <p className="text-ash-grey">No orders found</p>
        </div>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <p className="font-syne font-bold text-lg">{order.id}</p>
                  <span className={`text-xs px-2 py-1 border ${ORDER_STATUS_COLORS[order.status] || 'bg-ash-grey/20'}`}>{order.status?.toUpperCase()}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-ash-grey text-xs uppercase mb-1">Customer</p>
                    <p className="font-medium">{order.address?.full_name}</p>
                    <p className="text-ash-grey">{order.address?.phone}</p>
                  </div>
                  <div>
                    <p className="text-ash-grey text-xs uppercase mb-1">Address</p>
                    <p className="text-sm">{order.address?.address_line1}</p>
                    <p className="text-sm text-ash-grey">{order.address?.city}, {order.address?.state} - {order.address?.pincode}</p>
                  </div>
                  <div>
                    <p className="text-ash-grey text-xs uppercase mb-1">Payment</p>
                    <p className="font-bold text-lg">₹{order.total_amount}</p>
                    <p className="text-xs text-ash-grey">{order.payment_method?.toUpperCase()}</p>
                    {order.cod_balance > 0 && <p className="text-xs text-yellow-400">COD Balance: ₹{order.cod_balance}</p>}
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-ash-grey/20">
                  <p className="text-ash-grey text-xs uppercase mb-2">Items ({order.items?.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {order.items?.map((item, idx) => (
                      <span key={idx} className="text-xs bg-ash-grey/10 px-2 py-1">{item.name || item.product_id} × {item.quantity} ({item.size})</span>
                    ))}
                  </div>
                </div>
                {order.tracking_number && (
                  <div className="mt-4 pt-4 border-t border-ash-grey/20">
                    <p className="text-xs text-ash-grey">Tracking: <span className="text-bone-white">{order.tracking_number}</span> ({order.courier})</p>
                  </div>
                )}
              </div>
              <button onClick={() => onSelectOrder(order)} className="flex items-center justify-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase hover:bg-sand-beige">
                <Edit2 className="w-4 h-4" /> Update
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

// ============= Returns Tab =============
const ReturnsTab = ({ returns, returnFilter, setReturnFilter, fetchReturns, onUpdateStatus }) => (
  <div className="space-y-6" data-testid="returns-tab">
    <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Returns</h2>
    
    <select value={returnFilter} onChange={(e) => { setReturnFilter(e.target.value); fetchReturns(); }} className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
      <option value="">All Status</option>
      <option value="requested">Requested</option>
      <option value="approved">Approved</option>
      <option value="rejected">Rejected</option>
      <option value="refunded">Refunded</option>
    </select>

    <div className="space-y-4">
      {returns.length === 0 ? (
        <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
          <RotateCcw className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
          <p className="text-ash-grey">No return requests</p>
        </div>
      ) : (
        returns.map((ret) => (
          <div key={ret.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <p className="font-syne font-bold">{ret.id}</p>
                  <span className={`text-xs px-2 py-1 border ${RETURN_STATUS_COLORS[ret.status] || 'bg-ash-grey/20'}`}>{ret.status?.toUpperCase()}</span>
                </div>
                <p className="text-sm text-ash-grey mb-2">Order: {ret.order_id}</p>
                <p className="text-sm"><span className="text-ash-grey">Reason:</span> {ret.reason}</p>
                {ret.admin_notes && <p className="text-sm mt-2"><span className="text-ash-grey">Notes:</span> {ret.admin_notes}</p>}
                {ret.stock_restored && <p className="text-xs text-green-400 mt-2">Stock restored</p>}
                <p className="text-xs text-ash-grey mt-2">{new Date(ret.created_at).toLocaleDateString()}</p>
              </div>
              <div className="flex flex-col gap-2">
                {ret.status === 'requested' && (
                  <>
                    <button onClick={() => onUpdateStatus(ret.id, 'approved', true)} className="flex items-center justify-center gap-2 bg-green-500/20 text-green-400 border border-green-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-green-500/30">
                      <CheckCircle className="w-4 h-4" /> Approve & Restore Stock
                    </button>
                    <button onClick={() => onUpdateStatus(ret.id, 'rejected', false)} className="flex items-center justify-center gap-2 bg-red-500/20 text-red-400 border border-red-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-red-500/30">
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </>
                )}
                {ret.status === 'approved' && (
                  <button onClick={() => onUpdateStatus(ret.id, 'refunded', false)} className="flex items-center justify-center gap-2 bg-blue-500/20 text-blue-400 border border-blue-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-blue-500/30">
                    Mark Refunded
                  </button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

// ============= Inventory Tab =============
const InventoryTab = ({ categories, collections, sizes, coupons, deliveryPartners, onEditCategory, onDeleteCategory, onAddCategory, onEditCollection, onAddCollection, onEditSize, onAddSize, onEditCoupon, onAddCoupon }) => (
  <div className="space-y-8" data-testid="inventory-tab">
    <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Inventory & Settings</h2>
    
    {/* Categories */}
    <Section title="Categories" icon={Layers} onAdd={onAddCategory}>
      {categories.map(cat => (
        <ItemRow key={cat.id} item={cat} onEdit={() => onEditCategory(cat)} onDelete={() => onDeleteCategory(cat.id)} badge={cat.is_active ? 'Active' : 'Inactive'} badgeColor={cat.is_active ? 'green' : 'gray'} />
      ))}
    </Section>

    {/* Collections */}
    <Section title="Collections" icon={Tag} onAdd={onAddCollection}>
      {collections.map(col => (
        <ItemRow key={col.id} item={col} onEdit={() => onEditCollection(col)} badge={col.type === 'auto' ? 'Auto' : 'Manual'} badgeColor={col.type === 'auto' ? 'blue' : 'gray'} />
      ))}
    </Section>

    {/* Sizes */}
    <Section title="Size Chart" icon={Ruler} onAdd={onAddSize}>
      {sizes.map(size => (
        <ItemRow key={size.id} item={{ name: `${size.name} - ${size.label}`, description: `Chest: ${size.measurements?.chest || '-'}, Length: ${size.measurements?.length || '-'}` }} onEdit={() => onEditSize(size)} badge={size.is_active ? 'Active' : 'Inactive'} badgeColor={size.is_active ? 'green' : 'gray'} />
      ))}
    </Section>

    {/* Coupons */}
    <Section title="Coupons" icon={Percent} onAdd={onAddCoupon}>
      {coupons.map(coupon => (
        <ItemRow key={coupon.id} item={{ name: coupon.code, description: `${coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`} off (Min: ₹${coupon.min_cart_value})` }} onEdit={() => onEditCoupon(coupon)} badge={coupon.is_active ? 'Active' : 'Inactive'} badgeColor={coupon.is_active ? 'green' : 'gray'} />
      ))}
    </Section>
  </div>
);

const Section = ({ title, icon: Icon, children, onAdd }) => (
  <div>
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-syne font-bold text-lg uppercase flex items-center gap-2"><Icon className="w-5 h-5" /> {title}</h3>
      <button onClick={onAdd} className="flex items-center gap-1 text-xs text-ash-grey hover:text-bone-white"><Plus className="w-4 h-4" /> Add</button>
    </div>
    <div className="space-y-2">{children}</div>
  </div>
);

const ItemRow = ({ item, onEdit, onDelete, badge, badgeColor }) => (
  <div className="bg-ash-grey/10 border border-ash-grey/20 p-3 flex items-center justify-between">
    <div>
      <p className="font-medium">{item.name}</p>
      {item.description && <p className="text-xs text-ash-grey">{item.description}</p>}
    </div>
    <div className="flex items-center gap-3">
      {badge && <span className={`text-xs px-2 py-1 ${badgeColor === 'green' ? 'bg-green-500/20 text-green-400' : badgeColor === 'blue' ? 'bg-blue-500/20 text-blue-400' : 'bg-ash-grey/20 text-ash-grey'}`}>{badge}</span>}
      <button onClick={onEdit} className="text-ash-grey hover:text-bone-white"><Edit2 className="w-4 h-4" /></button>
      {onDelete && <button onClick={onDelete} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></button>}
    </div>
  </div>
);

// ============= Delivery Partners Tab (Courier-Agnostic) =============
const DeliveryPartnersTab = () => {
  const [partners, setPartners] = useState([]);
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [deliverySettings, setDeliverySettings] = useState({
    default_priority: 'cheapest',
    show_comparison: true,
    allow_customer_selection: true,
    fallback_enabled: true
  });
  const [pendingOrders, setPendingOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPartners();
    fetchDeliverySettings();
    fetchPendingOrders();
  }, []);

  const fetchPartners = async () => {
    try {
      const response = await axios.get(`${API}/admin/delivery-partners`);
      setPartners(response.data);
    } catch (error) {
      console.error('Failed to fetch delivery partners:', error);
    }
  };

  const fetchDeliverySettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/delivery-settings`);
      if (response.data) setDeliverySettings(response.data);
    } catch (error) {
      console.error('Failed to fetch delivery settings:', error);
    }
  };

  const fetchPendingOrders = async () => {
    try {
      const response = await axios.get(`${API}/admin/orders`);
      const pending = response.data.filter(o => ['pending', 'confirmed', 'processing'].includes(o.status) && !o.tracking_number);
      setPendingOrders(pending);
    } catch (error) {
      console.error('Failed to fetch pending orders:', error);
    }
  };

  const saveDeliverySettings = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/delivery-settings`, deliverySettings);
      toast.success('Delivery settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const savePartner = async (partnerData) => {
    try {
      if (editingPartner) {
        await axios.put(`${API}/admin/delivery-partners/${editingPartner.id}`, partnerData);
        toast.success('Partner updated');
      } else {
        await axios.post(`${API}/admin/delivery-partners`, partnerData);
        toast.success('Partner added');
      }
      setShowPartnerModal(false);
      setEditingPartner(null);
      fetchPartners();
    } catch (error) {
      toast.error('Failed to save partner');
    }
  };

  const deletePartner = async (id) => {
    if (!window.confirm('Are you sure you want to delete this delivery partner?')) return;
    try {
      await axios.delete(`${API}/admin/delivery-partners/${id}`);
      toast.success('Partner deleted');
      fetchPartners();
    } catch (error) {
      toast.error('Failed to delete partner');
    }
  };

  const togglePartner = async (partner) => {
    try {
      await axios.put(`${API}/admin/delivery-partners/${partner.id}`, { ...partner, is_active: !partner.is_active });
      fetchPartners();
    } catch (error) {
      toast.error('Failed to update partner');
    }
  };

  const assignCourier = async (orderId, partnerId) => {
    try {
      await axios.post(`${API}/admin/orders/${orderId}/assign-courier`, { partner_id: partnerId });
      toast.success('Courier assigned');
      fetchPendingOrders();
    } catch (error) {
      toast.error('Failed to assign courier');
    }
  };

  return (
    <div className="space-y-6" data-testid="delivery-tab">
      <div className="flex items-center justify-between">
        <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Delivery Partners</h2>
        <button onClick={() => { setEditingPartner(null); setShowPartnerModal(true); }} className="bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Partner
        </button>
      </div>

      {/* Delivery Settings */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <h3 className="font-bold text-lg mb-4">Delivery Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Default Priority</label>
            <select value={deliverySettings.default_priority} onChange={(e) => setDeliverySettings({ ...deliverySettings, default_priority: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
              <option value="cheapest">Cheapest First</option>
              <option value="fastest">Fastest First</option>
              <option value="manual">Manual Selection</option>
            </select>
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={deliverySettings.show_comparison} onChange={(e) => setDeliverySettings({ ...deliverySettings, show_comparison: e.target.checked })} className="w-4 h-4 accent-bone-white" />
              <span className="text-sm">Show courier comparison at checkout</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={deliverySettings.allow_customer_selection} onChange={(e) => setDeliverySettings({ ...deliverySettings, allow_customer_selection: e.target.checked })} className="w-4 h-4 accent-bone-white" />
              <span className="text-sm">Allow customer to select courier</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={deliverySettings.fallback_enabled} onChange={(e) => setDeliverySettings({ ...deliverySettings, fallback_enabled: e.target.checked })} className="w-4 h-4 accent-bone-white" />
              <span className="text-sm">Auto-fallback if primary courier unavailable</span>
            </label>
          </div>
        </div>
        <button onClick={saveDeliverySettings} disabled={loading} className="mt-4 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Partners List */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <h3 className="font-bold text-lg mb-4">Delivery Partners ({partners.length})</h3>
        {partners.length === 0 ? (
          <p className="text-sm text-ash-grey">No delivery partners configured. Add a partner to get started.</p>
        ) : (
          <div className="space-y-3">
            {partners.map(partner => (
              <div key={partner.id} className="flex items-center justify-between bg-dheet-black/50 p-4 border border-ash-grey/20">
                <div className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${partner.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                  <div>
                    <p className="font-medium">{partner.name}</p>
                    <p className="text-xs text-ash-grey">
                      {partner.delivery_type || 'Standard'} • 
                      {partner.cod_available ? ' COD Available' : ' Prepaid Only'} • 
                      ETA: {partner.default_eta_days || '5-7'} days • 
                      Base Rate: ₹{partner.base_rate || 0}
                    </p>
                    {partner.supported_pincodes && <p className="text-xs text-ash-grey mt-1">Pincodes: {partner.supported_pincodes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => togglePartner(partner)} className={`px-3 py-1 text-xs ${partner.is_active ? 'bg-green-600/20 text-green-400' : 'bg-red-600/20 text-red-400'}`}>
                    {partner.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button onClick={() => { setEditingPartner(partner); setShowPartnerModal(true); }} className="text-ash-grey hover:text-bone-white p-2">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => deletePartner(partner.id)} className="text-red-400 hover:text-red-300 p-2">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Orders Ready to Ship */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">Orders Ready to Ship ({pendingOrders.length})</h3>
          <button onClick={fetchPendingOrders} className="text-sm text-ash-grey hover:text-bone-white flex items-center gap-1">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
        {pendingOrders.length === 0 ? (
          <p className="text-sm text-ash-grey">No orders waiting to be shipped.</p>
        ) : (
          <div className="space-y-3">
            {pendingOrders.slice(0, 10).map(order => (
              <div key={order.id} className="flex items-center justify-between bg-dheet-black/50 p-3 border border-ash-grey/20">
                <div>
                  <p className="font-medium">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-xs text-ash-grey">{order.address?.full_name} • {order.address?.city}, {order.address?.pincode}</p>
                  <p className="text-xs text-ash-grey">₹{order.total_amount} • {order.payment_method?.toUpperCase()}</p>
                </div>
                <div className="flex gap-2">
                  <select onChange={(e) => e.target.value && assignCourier(order.id, e.target.value)} className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-xs text-bone-white" defaultValue="">
                    <option value="">Select Courier</option>
                    {partners.filter(p => p.is_active).map(p => (
                      <option key={p.id} value={p.id}>{p.name} - ₹{p.base_rate || 0}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Partner Modal */}
      {showPartnerModal && (
        <DeliveryPartnerModal
          partner={editingPartner}
          onClose={() => { setShowPartnerModal(false); setEditingPartner(null); }}
          onSave={savePartner}
        />
      )}
    </div>
  );
};

// Delivery Partner Modal
const DeliveryPartnerModal = ({ partner, onClose, onSave }) => {
  const [formData, setFormData] = useState(partner || {
    name: '',
    delivery_type: 'standard',
    base_rate: 0,
    per_kg_rate: 0,
    cod_available: true,
    cod_charges: 0,
    default_eta_days: 5,
    supported_pincodes: '',
    tracking_url_template: '',
    is_active: true,
    priority: 1
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('Partner name is required');
      return;
    }
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <h2 className="font-syne font-bold text-lg uppercase">{partner ? 'Edit Partner' : 'Add Partner'}</h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Partner Name *</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Delhivery, BlueDart" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Delivery Type</label>
              <select value={formData.delivery_type} onChange={(e) => setFormData({ ...formData, delivery_type: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
                <option value="standard">Standard</option>
                <option value="express">Express</option>
                <option value="same_day">Same Day</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Priority (1=Highest)</label>
              <input type="number" min="1" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 1 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Base Rate (₹)</label>
              <input type="number" min="0" value={formData.base_rate} onChange={(e) => setFormData({ ...formData, base_rate: parseFloat(e.target.value) || 0 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Per KG Rate (₹)</label>
              <input type="number" min="0" value={formData.per_kg_rate} onChange={(e) => setFormData({ ...formData, per_kg_rate: parseFloat(e.target.value) || 0 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Default ETA (Days)</label>
              <input type="number" min="1" value={formData.default_eta_days} onChange={(e) => setFormData({ ...formData, default_eta_days: parseInt(e.target.value) || 5 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">COD Charges (₹)</label>
              <input type="number" min="0" value={formData.cod_charges} onChange={(e) => setFormData({ ...formData, cod_charges: parseFloat(e.target.value) || 0 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Supported Pincodes (comma-separated or range like 110001-110099, leave empty for all)</label>
            <input type="text" value={formData.supported_pincodes} onChange={(e) => setFormData({ ...formData, supported_pincodes: e.target.value })} placeholder="e.g., 110001, 110002, 400001-400099" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Tracking URL Template (use {'{tracking_number}'} as placeholder)</label>
            <input type="text" value={formData.tracking_url_template} onChange={(e) => setFormData({ ...formData, tracking_url_template: e.target.value })} placeholder="e.g., https://www.delhivery.com/track/package/{tracking_number}" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.cod_available} onChange={(e) => setFormData({ ...formData, cod_available: e.target.checked })} className="w-4 h-4 accent-bone-white" />
              <span className="text-sm">COD Available</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="w-4 h-4 accent-bone-white" />
              <span className="text-sm">Active</span>
            </label>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 border border-ash-grey/20 py-3 text-sm uppercase hover:bg-ash-grey/10">Cancel</button>
            <button type="submit" className="flex-1 bg-bone-white text-dheet-black py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save Partner</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============= Settings Tab =============
const SettingsTab = ({ brandSettings, storeSettings, onSaveBrand, onSaveStore }) => {
  const [brand, setBrand] = useState(brandSettings || {});
  const [store, setStore] = useState(storeSettings || {});
  const [activeSection, setActiveSection] = useState('branding');
  const [emailSettings, setEmailSettings] = useState({
    order_confirmation: true,
    order_shipped: true,
    order_delivered: true,
    order_cancelled: true,
    return_approved: true,
    return_rejected: true
  });
  const [recoverySettings, setRecoverySettings] = useState({
    enabled: true,
    first_email_delay_hours: 1,
    second_email_delay_hours: 24,
    first_email_coupon_id: null,
    second_email_coupon_id: null
  });
  const [paymentSettings, setPaymentSettings] = useState({
    razorpay_enabled: true,
    razorpay_mode: 'test',
    razorpay_test_key_id: '',
    razorpay_test_key_secret: '***HIDDEN***',
    razorpay_live_key_id: '',
    razorpay_live_key_secret: '***HIDDEN***',
    cod_enabled: true,
    cod_advance_amount: 150,
    min_order_for_cod: 0,
    max_order_for_cod: 50000
  });
  const [razorpayStatus, setRazorpayStatus] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [abandonedCarts, setAbandonedCarts] = useState([]);
  const [loadingSettings, setLoadingSettings] = useState(false);

  useEffect(() => {
    if (brandSettings) setBrand(brandSettings);
    if (storeSettings) setStore(storeSettings);
  }, [brandSettings, storeSettings]);

  useEffect(() => {
    if (activeSection === 'email' || activeSection === 'recovery') {
      fetchEmailSettings();
      fetchRecoverySettings();
      fetchCouponsForRecovery();
    }
    if (activeSection === 'recovery') {
      fetchAbandonedCarts();
    }
    if (activeSection === 'payment') {
      fetchPaymentSettings();
    }
  }, [activeSection]);

  const fetchEmailSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/email-settings`);
      setEmailSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch email settings:', error);
    }
  };

  const fetchRecoverySettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/abandoned-cart/settings`);
      setRecoverySettings(response.data);
    } catch (error) {
      console.error('Failed to fetch recovery settings:', error);
    }
  };

  const fetchCouponsForRecovery = async () => {
    try {
      const response = await axios.get(`${API}/admin/coupons`);
      setCoupons(response.data.filter(c => c.is_active));
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
    }
  };

  const fetchAbandonedCarts = async () => {
    try {
      const response = await axios.get(`${API}/admin/abandoned-carts`);
      setAbandonedCarts(response.data);
    } catch (error) {
      console.error('Failed to fetch abandoned carts:', error);
    }
  };

  const saveEmailSettings = async () => {
    setLoadingSettings(true);
    try {
      await axios.put(`${API}/admin/email-settings`, emailSettings);
      toast.success('Email settings saved');
    } catch (error) {
      toast.error('Failed to save email settings');
    } finally {
      setLoadingSettings(false);
    }
  };

  const saveRecoverySettings = async () => {
    setLoadingSettings(true);
    try {
      await axios.put(`${API}/admin/abandoned-cart/settings`, recoverySettings);
      toast.success('Recovery settings saved');
    } catch (error) {
      toast.error('Failed to save recovery settings');
    } finally {
      setLoadingSettings(false);
    }
  };

  const sendRecoveryEmail = async (cartId) => {
    try {
      await axios.post(`${API}/admin/abandoned-cart/${cartId}/send-recovery`);
      toast.success('Recovery email sent');
      fetchAbandonedCarts();
    } catch (error) {
      toast.error('Failed to send recovery email');
    }
  };

  const fetchPaymentSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/payment-settings`);
      setPaymentSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch payment settings:', error);
    }
  };

  const savePaymentSettings = async () => {
    setLoadingSettings(true);
    try {
      await axios.put(`${API}/admin/payment-settings`, paymentSettings);
      toast.success('Payment settings saved');
      verifyRazorpay();
    } catch (error) {
      toast.error('Failed to save payment settings');
    } finally {
      setLoadingSettings(false);
    }
  };

  const verifyRazorpay = async () => {
    try {
      const response = await axios.get(`${API}/admin/payment-settings/verify`);
      setRazorpayStatus(response.data);
    } catch (error) {
      setRazorpayStatus({ status: 'error', message: 'Connection failed' });
    }
  };

  const updateContact = (index, field, value) => {
    const contacts = [...(brand.contact_details || [])];
    contacts[index] = { ...contacts[index], [field]: value };
    setBrand({ ...brand, contact_details: contacts });
  };

  const addContact = () => {
    const contacts = [...(brand.contact_details || [])];
    contacts.push({ id: `contact_${Date.now()}`, type: 'phone', value: '', label: '', is_visible: true, display_order: contacts.length });
    setBrand({ ...brand, contact_details: contacts });
  };

  const removeContact = (index) => {
    const contacts = brand.contact_details.filter((_, i) => i !== index);
    setBrand({ ...brand, contact_details: contacts });
  };

  const updateAddress = (index, field, value) => {
    const addresses = [...(brand.addresses || [])];
    addresses[index] = { ...addresses[index], [field]: value };
    setBrand({ ...brand, addresses: addresses });
  };

  return (
    <div className="space-y-6" data-testid="settings-tab">
      <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Settings</h2>
      
      {/* Section Tabs */}
      <div className="flex gap-4 border-b border-ash-grey/20 overflow-x-auto">
        {['branding', 'brand', 'store', 'payment', 'contact', 'addresses', 'email', 'recovery', 'copyright', 'grid', 'header', 'announcements'].map(section => (
          <button key={section} onClick={() => setActiveSection(section)} className={`pb-3 px-2 text-sm uppercase whitespace-nowrap ${activeSection === section ? 'text-bone-white border-b-2 border-bone-white' : 'text-ash-grey'}`}>
            {section === 'recovery' ? 'Cart Recovery' : section}
          </button>
        ))}
      </div>

      {/* Branding Settings */}
      {activeSection === 'branding' && <BrandingTab />}

      {/* Copyright Settings */}
      {activeSection === 'copyright' && <CopyrightSettings />}

      {/* Grid Settings */}
      {activeSection === 'grid' && <GridSettings />}

      {/* Header Settings */}
      {activeSection === 'header' && <HeaderSettings />}

      {/* Announcement Settings */}
      {activeSection === 'announcements' && <AnnouncementSettings />}

      {/* Brand Settings */}
      {activeSection === 'brand' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Brand Name</label>
              <input type="text" value={brand.brand_name || ''} onChange={(e) => setBrand({ ...brand, brand_name: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Tagline</label>
              <input type="text" value={brand.tagline || ''} onChange={(e) => setBrand({ ...brand, tagline: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Support Email</label>
              <input type="email" value={brand.support_email || ''} onChange={(e) => setBrand({ ...brand, support_email: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Support Phone</label>
              <input type="text" value={brand.support_phone || ''} onChange={(e) => setBrand({ ...brand, support_phone: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Business Hours</label>
            <input type="text" value={brand.business_hours || ''} onChange={(e) => setBrand({ ...brand, business_hours: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Instagram</label>
              <input type="text" value={brand.social_links?.instagram || ''} onChange={(e) => setBrand({ ...brand, social_links: { ...brand.social_links, instagram: e.target.value } })} placeholder="@handle" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Facebook</label>
              <input type="text" value={brand.social_links?.facebook || ''} onChange={(e) => setBrand({ ...brand, social_links: { ...brand.social_links, facebook: e.target.value } })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Twitter</label>
              <input type="text" value={brand.social_links?.twitter || ''} onChange={(e) => setBrand({ ...brand, social_links: { ...brand.social_links, twitter: e.target.value } })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">YouTube</label>
              <input type="text" value={brand.social_links?.youtube || ''} onChange={(e) => setBrand({ ...brand, social_links: { ...brand.social_links, youtube: e.target.value } })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <button onClick={() => onSaveBrand(brand)} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save Brand Settings</button>
        </div>
      )}

      {/* Store Settings */}
      {activeSection === 'store' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Store Name</label>
              <input type="text" value={store.store_name || ''} onChange={(e) => setStore({ ...store, store_name: e.target.value })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Min Order Amount (₹)</label>
              <input type="number" value={store.min_order_amount || 0} onChange={(e) => setStore({ ...store, min_order_amount: parseInt(e.target.value) })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">COD Fee (₹)</label>
              <input type="number" value={store.cod_fee || 150} onChange={(e) => setStore({ ...store, cod_fee: parseInt(e.target.value) })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Low Stock Threshold</label>
              <input type="number" value={store.low_stock_threshold || 5} onChange={(e) => setStore({ ...store, low_stock_threshold: parseInt(e.target.value) })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={store.cod_enabled || false} onChange={(e) => setStore({ ...store, cod_enabled: e.target.checked })} className="w-4 h-4 accent-bone-white" /> COD Enabled
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={store.enable_wishlist || false} onChange={(e) => setStore({ ...store, enable_wishlist: e.target.checked })} className="w-4 h-4 accent-bone-white" /> Enable Wishlist
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={store.store_paused || false} onChange={(e) => setStore({ ...store, store_paused: e.target.checked })} className="w-4 h-4 accent-bone-white" /> Pause Store
            </label>
          </div>
          <button onClick={() => onSaveStore(store)} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save Store Settings</button>
        </div>
      )}

      {/* Payment Settings */}
      {activeSection === 'payment' && (
        <div className="space-y-6">
          {/* Razorpay Status */}
          {razorpayStatus && (
            <div className={`p-4 border ${razorpayStatus.status === 'connected' ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${razorpayStatus.status === 'connected' ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-sm font-medium">{razorpayStatus.status === 'connected' ? 'Razorpay Connected' : 'Razorpay Connection Failed'}</span>
              </div>
              {razorpayStatus.message && <p className="text-xs text-ash-grey mt-2">{razorpayStatus.message}</p>}
            </div>
          )}

          {/* Razorpay Enable/Disable */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4">Razorpay Payment Gateway</h3>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={paymentSettings.razorpay_enabled} onChange={(e) => setPaymentSettings({ ...paymentSettings, razorpay_enabled: e.target.checked })} className="w-5 h-5 accent-bone-white" />
                <span>Enable Razorpay Payments</span>
              </label>

              {paymentSettings.razorpay_enabled && (
                <>
                  {/* Mode Toggle */}
                  <div className="flex gap-4 mt-4">
                    <label className={`flex-1 p-4 border cursor-pointer text-center ${paymentSettings.razorpay_mode === 'test' ? 'border-yellow-500 bg-yellow-500/10' : 'border-ash-grey/20'}`}>
                      <input type="radio" name="razorpay_mode" value="test" checked={paymentSettings.razorpay_mode === 'test'} onChange={() => setPaymentSettings({ ...paymentSettings, razorpay_mode: 'test' })} className="sr-only" />
                      <span className="font-bold uppercase">Test Mode</span>
                      <p className="text-xs text-ash-grey mt-1">For development & testing</p>
                    </label>
                    <label className={`flex-1 p-4 border cursor-pointer text-center ${paymentSettings.razorpay_mode === 'live' ? 'border-green-500 bg-green-500/10' : 'border-ash-grey/20'}`}>
                      <input type="radio" name="razorpay_mode" value="live" checked={paymentSettings.razorpay_mode === 'live'} onChange={() => setPaymentSettings({ ...paymentSettings, razorpay_mode: 'live' })} className="sr-only" />
                      <span className="font-bold uppercase">Live Mode</span>
                      <p className="text-xs text-ash-grey mt-1">For real transactions</p>
                    </label>
                  </div>

                  {/* Test Keys */}
                  {paymentSettings.razorpay_mode === 'test' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 p-4 bg-yellow-500/5 border border-yellow-500/20">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-2">Test Key ID</label>
                        <input type="text" value={paymentSettings.razorpay_test_key_id || ''} onChange={(e) => setPaymentSettings({ ...paymentSettings, razorpay_test_key_id: e.target.value })} placeholder="rzp_test_xxx" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-2">Test Key Secret</label>
                        <input type="password" value={paymentSettings.razorpay_test_key_secret || ''} onChange={(e) => setPaymentSettings({ ...paymentSettings, razorpay_test_key_secret: e.target.value })} placeholder="Enter new secret to change" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white font-mono" />
                      </div>
                    </div>
                  )}

                  {/* Live Keys */}
                  {paymentSettings.razorpay_mode === 'live' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 p-4 bg-green-500/5 border border-green-500/20">
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-2">Live Key ID</label>
                        <input type="text" value={paymentSettings.razorpay_live_key_id || ''} onChange={(e) => setPaymentSettings({ ...paymentSettings, razorpay_live_key_id: e.target.value })} placeholder="rzp_live_xxx" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-xs text-ash-grey uppercase mb-2">Live Key Secret</label>
                        <input type="password" value={paymentSettings.razorpay_live_key_secret || ''} onChange={(e) => setPaymentSettings({ ...paymentSettings, razorpay_live_key_secret: e.target.value })} placeholder="Enter new secret to change" className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white font-mono" />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* COD Settings */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4">Cash on Delivery (COD)</h3>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={paymentSettings.cod_enabled} onChange={(e) => setPaymentSettings({ ...paymentSettings, cod_enabled: e.target.checked })} className="w-5 h-5 accent-bone-white" />
                <span>Enable Cash on Delivery</span>
              </label>

              {paymentSettings.cod_enabled && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">COD Advance Amount (₹)</label>
                    <input type="number" value={paymentSettings.cod_advance_amount || 150} onChange={(e) => setPaymentSettings({ ...paymentSettings, cod_advance_amount: parseInt(e.target.value) })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
                  </div>
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Min Order for COD (₹)</label>
                    <input type="number" value={paymentSettings.min_order_for_cod || 0} onChange={(e) => setPaymentSettings({ ...paymentSettings, min_order_for_cod: parseInt(e.target.value) })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
                  </div>
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Max Order for COD (₹)</label>
                    <input type="number" value={paymentSettings.max_order_for_cod || 50000} onChange={(e) => setPaymentSettings({ ...paymentSettings, max_order_for_cod: parseInt(e.target.value) })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <button onClick={savePaymentSettings} disabled={loadingSettings} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
              {loadingSettings ? 'Saving...' : 'Save Payment Settings'}
            </button>
            <button onClick={verifyRazorpay} className="border border-ash-grey text-bone-white px-6 py-3 text-sm font-bold uppercase hover:bg-ash-grey/20">
              Verify Connection
            </button>
          </div>
        </div>
      )}

      {/* Contact Details */}
      {activeSection === 'contact' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ash-grey">Manage contact details shown on the website</p>
            <button onClick={addContact} className="flex items-center gap-1 text-xs bg-bone-white text-dheet-black px-3 py-2"><Plus className="w-4 h-4" /> Add Contact</button>
          </div>
          {brand.contact_details?.map((contact, idx) => (
            <div key={contact.id || idx} className="bg-ash-grey/10 border border-ash-grey/20 p-4 space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <select value={contact.type} onChange={(e) => updateContact(idx, 'type', e.target.value)} className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white">
                  <option value="phone">Phone</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="instagram">Instagram</option>
                </select>
                <input type="text" value={contact.value} onChange={(e) => updateContact(idx, 'value', e.target.value)} placeholder="Value" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <input type="text" value={contact.label} onChange={(e) => updateContact(idx, 'label', e.target.value)} placeholder="Label" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-sm">
                    <input type="checkbox" checked={contact.is_visible} onChange={(e) => updateContact(idx, 'is_visible', e.target.checked)} className="w-4 h-4 accent-bone-white" /> Visible
                  </label>
                  <button onClick={() => removeContact(idx)} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          ))}
          <button onClick={() => onSaveBrand(brand)} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save Contacts</button>
        </div>
      )}

      {/* Addresses */}
      {activeSection === 'addresses' && (
        <div className="space-y-4">
          {brand.addresses?.map((addr, idx) => (
            <div key={addr.id || idx} className="bg-ash-grey/10 border border-ash-grey/20 p-4 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold uppercase text-sm">{addr.type} Address</p>
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input type="checkbox" checked={addr.is_visible} onChange={(e) => updateAddress(idx, 'is_visible', e.target.checked)} className="w-4 h-4 accent-bone-white" /> Show on Website
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input type="text" value={addr.label} onChange={(e) => updateAddress(idx, 'label', e.target.value)} placeholder="Label" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <input type="text" value={addr.address_line1} onChange={(e) => updateAddress(idx, 'address_line1', e.target.value)} placeholder="Address Line 1" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <input type="text" value={addr.address_line2} onChange={(e) => updateAddress(idx, 'address_line2', e.target.value)} placeholder="Address Line 2" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <input type="text" value={addr.city} onChange={(e) => updateAddress(idx, 'city', e.target.value)} placeholder="City" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <input type="text" value={addr.state} onChange={(e) => updateAddress(idx, 'state', e.target.value)} placeholder="State" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
                <input type="text" value={addr.pincode} onChange={(e) => updateAddress(idx, 'pincode', e.target.value)} placeholder="Pincode" className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white" />
              </div>
            </div>
          ))}
          <button onClick={() => onSaveBrand(brand)} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige">Save Addresses</button>
        </div>
      )}

      {/* Email Notification Settings */}
      {activeSection === 'email' && (
        <div className="space-y-6">
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4">Order Email Notifications</h3>
            <p className="text-sm text-ash-grey mb-4">Configure which emails are sent automatically when order status changes.</p>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailSettings.order_confirmation} onChange={(e) => setEmailSettings({ ...emailSettings, order_confirmation: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Order Confirmation Email</span>
                <span className="text-xs text-ash-grey ml-auto">Sent when order is placed</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailSettings.order_shipped} onChange={(e) => setEmailSettings({ ...emailSettings, order_shipped: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Order Shipped Email</span>
                <span className="text-xs text-ash-grey ml-auto">Sent when order is shipped</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailSettings.order_delivered} onChange={(e) => setEmailSettings({ ...emailSettings, order_delivered: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Order Delivered Email</span>
                <span className="text-xs text-ash-grey ml-auto">Sent when order is delivered</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailSettings.order_cancelled} onChange={(e) => setEmailSettings({ ...emailSettings, order_cancelled: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Order Cancelled Email</span>
                <span className="text-xs text-ash-grey ml-auto">Sent when order is cancelled</span>
              </label>
            </div>
          </div>
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4">Return Email Notifications</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailSettings.return_approved} onChange={(e) => setEmailSettings({ ...emailSettings, return_approved: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Return Approved Email</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailSettings.return_rejected} onChange={(e) => setEmailSettings({ ...emailSettings, return_rejected: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Return Rejected Email</span>
              </label>
            </div>
          </div>
          <button onClick={saveEmailSettings} disabled={loadingSettings} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
            {loadingSettings ? 'Saving...' : 'Save Email Settings'}
          </button>
        </div>
      )}

      {/* Abandoned Cart Recovery */}
      {activeSection === 'recovery' && (
        <div className="space-y-6">
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Abandoned Cart Recovery</h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={recoverySettings.enabled} onChange={(e) => setRecoverySettings({ ...recoverySettings, enabled: e.target.checked })} className="w-4 h-4 accent-bone-white" />
                <span className="text-sm">Enabled</span>
              </label>
            </div>
            <p className="text-sm text-ash-grey mb-4">Automatically send recovery emails to customers who abandon their cart.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">First Email Delay (Hours)</label>
                <input type="number" value={recoverySettings.first_email_delay_hours} onChange={(e) => setRecoverySettings({ ...recoverySettings, first_email_delay_hours: parseInt(e.target.value) || 1 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Second Email Delay (Hours)</label>
                <input type="number" value={recoverySettings.second_email_delay_hours} onChange={(e) => setRecoverySettings({ ...recoverySettings, second_email_delay_hours: parseInt(e.target.value) || 24 })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Coupon for 1st Email (Optional)</label>
                <select value={recoverySettings.first_email_coupon_id || ''} onChange={(e) => setRecoverySettings({ ...recoverySettings, first_email_coupon_id: e.target.value || null })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
                  <option value="">No Coupon</option>
                  {coupons.map(c => (
                    <option key={c.id} value={c.id}>{c.code} - {c.discount_type === 'percentage' ? `${c.discount_value}%` : `₹${c.discount_value}`} off</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Coupon for 2nd Email (Optional)</label>
                <select value={recoverySettings.second_email_coupon_id || ''} onChange={(e) => setRecoverySettings({ ...recoverySettings, second_email_coupon_id: e.target.value || null })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
                  <option value="">No Coupon</option>
                  {coupons.map(c => (
                    <option key={c.id} value={c.id}>{c.code} - {c.discount_type === 'percentage' ? `${c.discount_value}%` : `₹${c.discount_value}`} off</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          
          <button onClick={saveRecoverySettings} disabled={loadingSettings} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
            {loadingSettings ? 'Saving...' : 'Save Recovery Settings'}
          </button>

          {/* Abandoned Carts List */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4">Abandoned Carts ({abandonedCarts.length})</h3>
            {abandonedCarts.length === 0 ? (
              <p className="text-sm text-ash-grey">No abandoned carts found.</p>
            ) : (
              <div className="space-y-3">
                {abandonedCarts.slice(0, 10).map(cart => (
                  <div key={cart.id} className="flex items-center justify-between bg-dheet-black/50 p-3 border border-ash-grey/20">
                    <div>
                      <p className="font-medium">{cart.user?.name || cart.user?.email || 'Unknown User'}</p>
                      <p className="text-xs text-ash-grey">{cart.items_count} items • Last active: {new Date(cart.last_activity).toLocaleString()}</p>
                      {cart.first_email_sent && <span className="text-xs text-yellow-400">1st email sent</span>}
                      {cart.second_email_sent && <span className="text-xs text-green-400 ml-2">2nd email sent</span>}
                    </div>
                    <button onClick={() => sendRecoveryEmail(cart.id)} className="text-xs bg-bone-white text-dheet-black px-3 py-2 hover:bg-sand-beige">
                      Send Recovery
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============= Modals =============
const AddProductModal = ({ product, setProduct, categories, sizes, onSubmit, onClose, onImageUpload, uploadingImage }) => {
  const activeSizes = sizes.filter(s => s.is_active).map(s => s.name);
  
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-4xl my-8">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <h2 className="font-syne font-bold text-xl uppercase">Add New Product</h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white"><X className="w-6 h-6" /></button>
        </div>
        <form onSubmit={onSubmit} className="p-4 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Product Name *" value={product.name} onChange={(v) => setProduct({ ...product, name: v })} required />
            <Input label="SKU" value={product.sku} onChange={(v) => setProduct({ ...product, sku: v })} placeholder="Auto-generated if empty" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input label="Price (₹) *" type="number" value={product.price} onChange={(v) => setProduct({ ...product, price: parseInt(v) || 0 })} required />
            <Input label="MRP (₹)" type="number" value={product.mrp} onChange={(v) => setProduct({ ...product, mrp: parseInt(v) || null })} />
            <Select label="Category" value={product.category} onChange={(v) => setProduct({ ...product, category: v, collection: v })} options={categories.map(c => ({ value: c.name, label: c.name }))} />
            <Select label="Status" value={product.status} onChange={(v) => setProduct({ ...product, status: v })} options={[{ value: 'active', label: 'Live' }, { value: 'hidden', label: 'Hidden' }]} />
          </div>
          <Textarea label="Description" value={product.description} onChange={(v) => setProduct({ ...product, description: v })} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Fabric" value={product.fabric} onChange={(v) => setProduct({ ...product, fabric: v })} placeholder="240 GSM Premium Cotton" />
            <Input label="GSM" type="number" value={product.gsm} onChange={(v) => setProduct({ ...product, gsm: parseInt(v) || null })} />
            <Input label="Fit Type" value={product.fit_type} onChange={(v) => setProduct({ ...product, fit_type: v })} placeholder="Oversized" />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-4">Stock by Size</label>
            <div className="grid grid-cols-5 md:grid-cols-7 gap-4">
              {activeSizes.map((size) => (
                <div key={size}>
                  <label className="block text-center text-sm font-bold mb-2">{size}</label>
                  <input type="number" value={product.stock[size] || 0} onChange={(e) => setProduct({ ...product, stock: { ...product.stock, [size]: parseInt(e.target.value) || 0 } })} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center text-bone-white" />
                </div>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-4">Product Images</label>
            <div className="flex flex-wrap gap-4">
              {product.images.map((img, idx) => (
                <div key={idx} className="relative w-20 h-24 bg-ash-grey/20">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setProduct({ ...product, images: product.images.filter((_, i) => i !== idx) })} className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"><X className="w-3 h-3" /></button>
                </div>
              ))}
              <label className="w-20 h-24 border border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-bone-white">
                <Upload className="w-5 h-5 text-ash-grey mb-1" />
                <span className="text-xs text-ash-grey">Upload</span>
                <input type="file" accept="image/*" onChange={(e) => onImageUpload(e)} className="hidden" disabled={uploadingImage} />
              </label>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Meta Title (SEO)" value={product.meta_title} onChange={(v) => setProduct({ ...product, meta_title: v })} />
            <Input label="URL Slug" value={product.slug} onChange={(v) => setProduct({ ...product, slug: v })} placeholder="auto-generated" />
          </div>
          <Textarea label="Meta Description (SEO)" value={product.meta_description} onChange={(v) => setProduct({ ...product, meta_description: v })} rows={2} />
          <div className="flex flex-wrap gap-6">
            <Checkbox label="Featured" checked={product.featured} onChange={(v) => setProduct({ ...product, featured: v })} />
            <Checkbox label="Bestseller" checked={product.bestseller} onChange={(v) => setProduct({ ...product, bestseller: v })} />
            <Checkbox label="Limited Drop" checked={product.limited} onChange={(v) => setProduct({ ...product, limited: v })} />
            <Checkbox label="New Arrival" checked={product.new_arrival} onChange={(v) => setProduct({ ...product, new_arrival: v })} />
            <Checkbox label="Free Shipping" checked={product.free_shipping} onChange={(v) => setProduct({ ...product, free_shipping: v })} />
          </div>
          <div className="flex gap-4 pt-4 border-t border-ash-grey/20">
            <button type="submit" className="flex-1 bg-bone-white text-dheet-black px-8 py-4 text-sm font-bold uppercase hover:bg-sand-beige">Create Product</button>
            <button type="button" onClick={onClose} className="px-8 py-4 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase hover:border-bone-white hover:text-bone-white">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CategoryModal = ({ category, sizes, onSave, onClose }) => {
  const [data, setData] = useState(category || { name: '', slug: '', description: '', is_active: true, display_order: 0, default_sizes: ['S', 'M', 'L', 'XL', 'XXL'] });
  return (
    <Modal title={category ? 'Edit Category' : 'Add Category'} onClose={onClose}>
      <Input label="Name *" value={data.name} onChange={(v) => setData({ ...data, name: v })} required />
      <Input label="Slug" value={data.slug} onChange={(v) => setData({ ...data, slug: v })} placeholder="auto-generated" />
      <Textarea label="Description" value={data.description} onChange={(v) => setData({ ...data, description: v })} />
      <Input label="Display Order" type="number" value={data.display_order} onChange={(v) => setData({ ...data, display_order: parseInt(v) || 0 })} />
      <Checkbox label="Active" checked={data.is_active} onChange={(v) => setData({ ...data, is_active: v })} />
      <ModalActions onSave={() => onSave(data)} onClose={onClose} />
    </Modal>
  );
};

// Color Manager Modal for editing color variants
const ColorManagerModal = ({ product, sizes, onSave, onClose }) => {
  const [variants, setVariants] = useState(product.color_variants || []);
  const [expanded, setExpanded] = useState(null);

  const defaultColors = [
    { name: 'Black', hex: '#000000' },
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Navy', hex: '#1E3A5F' },
    { name: 'Grey', hex: '#6B7280' },
    { name: 'Red', hex: '#DC2626' },
    { name: 'Green', hex: '#16A34A' },
    { name: 'Blue', hex: '#2563EB' },
    { name: 'Beige', hex: '#D4C5B5' },
    { name: 'Olive', hex: '#6B7F59' },
    { name: 'Maroon', hex: '#7F1D1D' },
  ];

  const addVariant = () => {
    const newVariant = {
      id: `color_${Date.now()}`,
      name: '',
      hex: '#000000',
      images: [],
      stock: sizes.reduce((acc, size) => ({ ...acc, [size]: 0 }), {})
    };
    setVariants([...variants, newVariant]);
    setExpanded(newVariant.id);
  };

  const updateVariant = (id, updates) => {
    setVariants(variants.map(v => v.id === id ? { ...v, ...updates } : v));
  };

  const removeVariant = (id) => {
    setVariants(variants.filter(v => v.id !== id));
    if (expanded === id) setExpanded(null);
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-3xl my-8">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <div>
            <h2 className="font-syne font-bold text-xl uppercase">Color Variants</h2>
            <p className="text-sm text-ash-grey">{product.name}</p>
          </div>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white"><X className="w-6 h-6" /></button>
        </div>
        
        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Add Color Button */}
          <button
            onClick={addVariant}
            className="w-full flex items-center justify-center gap-2 border border-dashed border-ash-grey/30 p-4 text-ash-grey hover:text-bone-white hover:border-bone-white"
          >
            <Plus className="w-5 h-5" /> Add Color Variant
          </button>

          {/* Color Variants List */}
          {variants.map((variant, idx) => (
            <div key={variant.id} className="border border-ash-grey/20">
              {/* Header */}
              <div
                onClick={() => setExpanded(expanded === variant.id ? null : variant.id)}
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-ash-grey/10"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded border border-ash-grey/30"
                    style={{ backgroundColor: variant.hex }}
                  />
                  <div>
                    <span className="font-medium">{variant.name || `Color ${idx + 1}`}</span>
                    <span className="text-xs text-ash-grey ml-2">
                      ({Object.values(variant.stock || {}).reduce((a, b) => a + b, 0)} units)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); removeVariant(variant.id); }}
                    className="text-red-400 hover:text-red-300 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {expanded === variant.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </div>

              {/* Expanded Content */}
              {expanded === variant.id && (
                <div className="p-4 border-t border-ash-grey/20 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Color Name"
                      value={variant.name}
                      onChange={(v) => updateVariant(variant.id, { name: v })}
                      placeholder="e.g., Midnight Black"
                    />
                    <div>
                      <label className="block text-xs text-ash-grey uppercase mb-2">Hex Color</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={variant.hex}
                          onChange={(e) => updateVariant(variant.id, { hex: e.target.value })}
                          className="w-10 h-10 border border-ash-grey/20 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={variant.hex}
                          onChange={(e) => updateVariant(variant.id, { hex: e.target.value })}
                          className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quick Color Selection */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Quick Select</label>
                    <div className="flex flex-wrap gap-2">
                      {defaultColors.map(color => (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => updateVariant(variant.id, { name: color.name, hex: color.hex })}
                          className={`w-8 h-8 rounded border-2 ${variant.name === color.name ? 'border-bone-white' : 'border-ash-grey/30'}`}
                          style={{ backgroundColor: color.hex }}
                          title={color.name}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Stock by Size */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Stock by Size</label>
                    <div className="grid grid-cols-5 md:grid-cols-7 gap-3">
                      {sizes.map(size => (
                        <div key={size}>
                          <label className="block text-center text-xs font-medium mb-1 text-ash-grey">{size}</label>
                          <input
                            type="number"
                            min="0"
                            value={variant.stock?.[size] || 0}
                            onChange={(e) => updateVariant(variant.id, {
                              stock: { ...variant.stock, [size]: parseInt(e.target.value) || 0 }
                            })}
                            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-center text-bone-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {variants.length === 0 && (
            <div className="text-center py-8 text-ash-grey text-sm">
              No color variants added. Click &quot;Add Color Variant&quot; to start.
            </div>
          )}
        </div>

        <div className="flex gap-4 p-4 border-t border-ash-grey/20">
          <button
            onClick={() => onSave(variants)}
            className="flex-1 bg-bone-white text-dheet-black px-8 py-4 text-sm font-bold uppercase hover:bg-sand-beige"
          >
            Save Changes
          </button>
          <button
            onClick={onClose}
            className="px-8 py-4 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase hover:border-bone-white hover:text-bone-white"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

const CollectionModal = ({ collection, onSave, onClose }) => {
  const [data, setData] = useState(collection || { name: '', slug: '', description: '', is_active: true, display_order: 0, type: 'manual' });
  return (
    <Modal title={collection ? 'Edit Collection' : 'Add Collection'} onClose={onClose}>
      <Input label="Name *" value={data.name} onChange={(v) => setData({ ...data, name: v })} required />
      <Input label="Slug" value={data.slug} onChange={(v) => setData({ ...data, slug: v })} />
      <Textarea label="Description" value={data.description} onChange={(v) => setData({ ...data, description: v })} />
      <Select label="Type" value={data.type} onChange={(v) => setData({ ...data, type: v })} options={[{ value: 'manual', label: 'Manual' }, { value: 'auto', label: 'Auto (Bestsellers, New)' }]} />
      <Checkbox label="Active" checked={data.is_active} onChange={(v) => setData({ ...data, is_active: v })} />
      <ModalActions onSave={() => onSave(data)} onClose={onClose} />
    </Modal>
  );
};

const SizeModal = ({ size, onSave, onClose }) => {
  const [data, setData] = useState(size || { name: '', label: '', display_order: 0, is_active: true, measurements: { chest: '', length: '' } });
  return (
    <Modal title={size ? 'Edit Size' : 'Add Size'} onClose={onClose}>
      <div className="grid grid-cols-2 gap-4">
        <Input label="Size Code *" value={data.name} onChange={(v) => setData({ ...data, name: v })} placeholder="XL" required />
        <Input label="Display Label" value={data.label} onChange={(v) => setData({ ...data, label: v })} placeholder="Extra Large" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input label="Chest (inches)" value={data.measurements?.chest} onChange={(v) => setData({ ...data, measurements: { ...data.measurements, chest: v } })} />
        <Input label="Length (inches)" value={data.measurements?.length} onChange={(v) => setData({ ...data, measurements: { ...data.measurements, length: v } })} />
      </div>
      <Input label="Display Order" type="number" value={data.display_order} onChange={(v) => setData({ ...data, display_order: parseInt(v) || 0 })} />
      <Checkbox label="Active" checked={data.is_active} onChange={(v) => setData({ ...data, is_active: v })} />
      <ModalActions onSave={() => onSave(data)} onClose={onClose} />
    </Modal>
  );
};

// ============= Coupons Tab =============
const CouponsTab = ({ coupons, fetchCoupons, onEdit, onAdd }) => {
  const [filter, setFilter] = useState('all'); // all, active, expired, disabled
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async (couponId) => {
    if (!window.confirm('Delete this coupon?')) return;
    setDeleting(couponId);
    try {
      await axios.delete(`${API}/admin/coupons/${couponId}`);
      toast.success('Coupon deleted');
      fetchCoupons();
    } catch (error) {
      toast.error('Failed to delete coupon');
    } finally {
      setDeleting(null);
    }
  };

  const handleToggleActive = async (coupon) => {
    try {
      await axios.put(`${API}/admin/coupons/${coupon.id}`, { is_active: !coupon.is_active });
      toast.success(coupon.is_active ? 'Coupon disabled' : 'Coupon enabled');
      fetchCoupons();
    } catch (error) {
      toast.error('Failed to update coupon');
    }
  };

  const filteredCoupons = coupons.filter(c => {
    if (filter === 'all') return true;
    return c.status === filter;
  });

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-500/20 text-green-400 border-green-500/30',
      expired: 'bg-red-500/20 text-red-400 border-red-500/30',
      disabled: 'bg-ash-grey/20 text-ash-grey border-ash-grey/30',
      scheduled: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      exhausted: 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    };
    return styles[status] || styles.disabled;
  };

  return (
    <div className="space-y-6" data-testid="coupons-tab">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Coupons & Discounts</h2>
          <p className="text-sm text-ash-grey mt-1">Manage discount codes and promotional offers</p>
        </div>
        <button 
          onClick={onAdd} 
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase hover:bg-sand-beige"
          data-testid="add-coupon-button"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase tracking-wider mb-1">Total Coupons</p>
          <p className="font-syne font-bold text-2xl">{coupons.length}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 p-4">
          <p className="text-xs text-green-400 uppercase tracking-wider mb-1">Active</p>
          <p className="font-syne font-bold text-2xl text-green-400">{coupons.filter(c => c.status === 'active').length}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase tracking-wider mb-1">Total Uses</p>
          <p className="font-syne font-bold text-2xl">{coupons.reduce((sum, c) => sum + (c.used_count || 0), 0)}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase tracking-wider mb-1">Total Discount Given</p>
          <p className="font-syne font-bold text-2xl">₹{coupons.reduce((sum, c) => sum + (c.total_discount_given || 0), 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'active', 'scheduled', 'expired', 'disabled', 'exhausted'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 text-xs uppercase tracking-wider border transition-colors ${
              filter === f 
                ? 'bg-bone-white text-dheet-black border-bone-white' 
                : 'border-ash-grey/30 text-ash-grey hover:border-bone-white hover:text-bone-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Coupons Table */}
      <div className="space-y-4">
        {filteredCoupons.length === 0 ? (
          <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
            <Percent className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
            <p className="text-ash-grey mb-4">No coupons found</p>
            <button onClick={onAdd} className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-xs font-bold uppercase">
              <Plus className="w-4 h-4" /> Create First Coupon
            </button>
          </div>
        ) : (
          filteredCoupons.map((coupon) => (
            <div key={coupon.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4" data-testid={`coupon-${coupon.id}`}>
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                {/* Coupon Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <p className="font-syne font-bold text-xl tracking-wider">{coupon.code}</p>
                    <span className={`text-xs px-2 py-1 border uppercase ${getStatusBadge(coupon.status)}`}>
                      {coupon.status}
                    </span>
                    {coupon.first_order_only && (
                      <span className="text-xs px-2 py-1 bg-purple-500/20 text-purple-400 border border-purple-500/30">
                        First Order
                      </span>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-ash-grey text-xs uppercase mb-1">Discount</p>
                      <p className="font-bold">
                        {coupon.discount_type === 'percentage' 
                          ? `${coupon.discount_value}% OFF` 
                          : `₹${coupon.discount_value} OFF`}
                        {coupon.max_discount_cap && coupon.discount_type === 'percentage' && (
                          <span className="text-ash-grey font-normal ml-1">(Max ₹{coupon.max_discount_cap})</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-ash-grey text-xs uppercase mb-1">Min Order</p>
                      <p className="font-bold">₹{coupon.min_cart_value || 0}</p>
                    </div>
                    <div>
                      <p className="text-ash-grey text-xs uppercase mb-1">Used</p>
                      <p className="font-bold">
                        {coupon.used_count || 0}
                        {coupon.max_uses && <span className="text-ash-grey font-normal"> / {coupon.max_uses}</span>}
                      </p>
                    </div>
                    <div>
                      <p className="text-ash-grey text-xs uppercase mb-1">Total Discount</p>
                      <p className="font-bold text-green-400">₹{(coupon.total_discount_given || 0).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Validity */}
                  {(coupon.valid_from || coupon.valid_until) && (
                    <div className="mt-3 pt-3 border-t border-ash-grey/20 text-xs text-ash-grey">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {coupon.valid_from && (
                        <span>From: {new Date(coupon.valid_from).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      )}
                      {coupon.valid_from && coupon.valid_until && <span className="mx-2">→</span>}
                      {coupon.valid_until && (
                        <span>Until: {new Date(coupon.valid_until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      )}
                    </div>
                  )}

                  {/* Description */}
                  {coupon.description && (
                    <p className="mt-2 text-sm text-ash-grey">{coupon.description}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-row lg:flex-col gap-2">
                  <button
                    onClick={() => handleToggleActive(coupon)}
                    className={`flex items-center justify-center gap-1 px-3 py-2 text-xs border transition-colors ${
                      coupon.is_active 
                        ? 'border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/20' 
                        : 'border-green-500/30 text-green-400 hover:bg-green-500/20'
                    }`}
                    title={coupon.is_active ? 'Disable' : 'Enable'}
                  >
                    {coupon.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span className="hidden lg:inline">{coupon.is_active ? 'Disable' : 'Enable'}</span>
                  </button>
                  <button
                    onClick={() => onEdit(coupon)}
                    className="flex items-center justify-center gap-1 border border-ash-grey/30 text-ash-grey px-3 py-2 text-xs hover:border-bone-white hover:text-bone-white transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span className="hidden lg:inline">Edit</span>
                  </button>
                  <button
                    onClick={() => handleDelete(coupon.id)}
                    disabled={deleting === coupon.id}
                    className="flex items-center justify-center gap-1 border border-red-500/30 text-red-400 px-3 py-2 text-xs hover:bg-red-500/20 transition-colors disabled:opacity-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden lg:inline">{deleting === coupon.id ? '...' : 'Delete'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Wrapper component that includes QR Campaigns tab
const CouponsTabWithQR = ({ coupons, fetchCoupons, onEdit, onAdd, token }) => {
  const [subTab, setSubTab] = useState('coupons');

  return (
    <div className="space-y-6" data-testid="coupons-tab-with-qr">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Coupons & Discounts</h2>
          <p className="text-sm text-ash-grey mt-1">Manage discount codes and QR campaigns</p>
        </div>
        {subTab === 'coupons' && (
          <button 
            onClick={onAdd} 
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase hover:bg-sand-beige"
            data-testid="add-coupon-button"
          >
            <Plus className="w-4 h-4" /> Create Coupon
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-ash-grey/20 pb-4">
        <button
          onClick={() => setSubTab('coupons')}
          data-testid="subtab-coupons"
          className={`flex items-center gap-2 px-4 py-2 text-sm font-bold uppercase transition-colors ${
            subTab === 'coupons' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
          }`}
        >
          <Percent className="w-4 h-4" /> Regular Coupons
        </button>
        <button
          onClick={() => setSubTab('qr')}
          data-testid="subtab-qr"
          className={`flex items-center gap-2 px-4 py-2 text-sm font-bold uppercase transition-colors ${
            subTab === 'qr' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
          }`}
        >
          <QrCode className="w-4 h-4" /> QR Campaigns
        </button>
      </div>

      {/* Content based on sub-tab */}
      {subTab === 'coupons' ? (
        <CouponsTabContent
          coupons={coupons}
          fetchCoupons={fetchCoupons}
          onEdit={onEdit}
          onAdd={onAdd}
        />
      ) : (
        <QRCampaigns token={token} />
      )}
    </div>
  );
};

// Just the content portion of CouponsTab without header (for use in wrapper)
const CouponsTabContent = ({ coupons, fetchCoupons, onEdit, onAdd }) => {
  const [filter, setFilter] = useState('all');
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async (couponId) => {
    if (!window.confirm('Delete this coupon?')) return;
    setDeleting(couponId);
    try {
      await axios.delete(`${API}/admin/coupons/${couponId}`);
      toast.success('Coupon deleted');
      fetchCoupons();
    } catch (error) {
      toast.error('Failed to delete coupon');
    } finally {
      setDeleting(null);
    }
  };

  const handleToggleActive = async (coupon) => {
    try {
      await axios.put(`${API}/admin/coupons/${coupon.id}`, { is_active: !coupon.is_active });
      toast.success(coupon.is_active ? 'Coupon disabled' : 'Coupon enabled');
      fetchCoupons();
    } catch (error) {
      toast.error('Failed to update coupon');
    }
  };

  const filteredCoupons = coupons.filter(c => {
    if (filter === 'all') return true;
    return c.status === filter;
  });

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-500/20 text-green-400 border-green-500/30',
      expired: 'bg-red-500/20 text-red-400 border-red-500/30',
      disabled: 'bg-ash-grey/20 text-ash-grey border-ash-grey/30',
      scheduled: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      exhausted: 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    };
    return styles[status] || styles.disabled;
  };

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase tracking-wider mb-1">Total Coupons</p>
          <p className="font-syne font-bold text-2xl">{coupons.length}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 p-4">
          <p className="text-xs text-green-400 uppercase tracking-wider mb-1">Active</p>
          <p className="font-syne font-bold text-2xl text-green-400">{coupons.filter(c => c.status === 'active').length}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase tracking-wider mb-1">Total Uses</p>
          <p className="font-syne font-bold text-2xl">{coupons.reduce((sum, c) => sum + (c.used_count || 0), 0)}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase tracking-wider mb-1">Total Discount Given</p>
          <p className="font-syne font-bold text-2xl">₹{coupons.reduce((sum, c) => sum + (c.total_discount_given || 0), 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'active', 'scheduled', 'expired', 'disabled', 'exhausted'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 text-xs uppercase tracking-wider border transition-colors ${
              filter === f 
                ? 'bg-bone-white text-dheet-black border-bone-white' 
                : 'border-ash-grey/30 text-ash-grey hover:border-bone-white hover:text-bone-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Coupons List */}
      <div className="space-y-4">
        {filteredCoupons.length === 0 ? (
          <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
            <Tag className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
            <p className="text-ash-grey">No coupons found</p>
          </div>
        ) : (
          filteredCoupons.map(coupon => (
            <div key={coupon.id} className="border border-ash-grey/20 p-4 hover:border-ash-grey/40 transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono font-bold text-lg tracking-wider">{coupon.code}</span>
                    <span className={`px-2 py-0.5 text-xs uppercase border ${getStatusBadge(coupon.status)}`}>
                      {coupon.status}
                    </span>
                    {coupon.first_order_only && (
                      <span className="px-2 py-0.5 text-xs uppercase bg-purple-500/20 text-purple-400 border border-purple-500/30">
                        First Order
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-ash-grey">{coupon.description}</p>
                </div>
                
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-xs text-ash-grey uppercase">Discount</p>
                    <p className="font-bold text-green-400">
                      {coupon.discount_type === 'percentage' ? `${coupon.discount_value}% OFF` : `₹${coupon.discount_value} OFF`}
                      {coupon.max_discount_cap && <span className="text-xs text-ash-grey ml-1">(Max ₹{coupon.max_discount_cap})</span>}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ash-grey uppercase">Min Order</p>
                    <p className="font-bold">₹{coupon.min_cart_value || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ash-grey uppercase">Used</p>
                    <p className="font-bold">{coupon.used_count || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ash-grey uppercase">Total Discount</p>
                    <p className="font-bold text-green-400">₹{(coupon.total_discount_given || 0).toLocaleString()}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(coupon)}
                    className={`px-3 py-1.5 text-xs uppercase ${
                      coupon.is_active 
                        ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30' 
                        : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                    }`}
                  >
                    {coupon.is_active ? <><EyeOff className="w-3 h-3 inline mr-1" /> Disable</> : <><Eye className="w-3 h-3 inline mr-1" /> Enable</>}
                  </button>
                  <button
                    onClick={() => onEdit(coupon)}
                    className="px-3 py-1.5 bg-ash-grey/20 text-bone-white hover:bg-ash-grey/30 text-xs uppercase"
                  >
                    <Edit2 className="w-3 h-3 inline mr-1" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(coupon.id)}
                    disabled={deleting === coupon.id}
                    className="px-3 py-1.5 bg-red-500/20 text-red-400 hover:bg-red-500/30 text-xs uppercase disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3 inline mr-1" />
                    {deleting === coupon.id ? '...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const CouponModal = ({ coupon, onSave, onClose }) => {
  const [data, setData] = useState(coupon || { 
    code: '', 
    discount_type: 'percentage', 
    discount_value: 10, 
    min_cart_value: 0,
    max_discount_cap: null,
    max_uses: null,
    max_uses_per_user: null,
    is_active: true,
    valid_from: '',
    valid_until: '',
    first_order_only: false,
    one_per_order: true,
    apply_before_tax: true,
    description: ''
  });
  const [generating, setGenerating] = useState(false);

  const generateCode = async () => {
    setGenerating(true);
    try {
      const response = await axios.post(`${API}/admin/coupons/generate`);
      setData({ ...data, code: response.data.code });
      toast.success('Code generated!');
    } catch (error) {
      toast.error('Failed to generate code');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-2xl my-8">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <h2 className="font-syne font-bold text-xl uppercase">{coupon ? 'Edit Coupon' : 'Create Coupon'}</h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white"><X className="w-6 h-6" /></button>
        </div>

        <div className="p-4 space-y-6">
          {/* Coupon Code */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Coupon Code *</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={data.code} 
                onChange={(e) => setData({ ...data, code: e.target.value.toUpperCase() })} 
                placeholder="e.g., DHEET20"
                className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white uppercase tracking-widest placeholder:text-ash-grey focus:border-bone-white focus:outline-none" 
              />
              <button
                type="button"
                onClick={generateCode}
                disabled={generating}
                className="px-4 py-3 border border-ash-grey/30 text-ash-grey text-xs uppercase hover:border-bone-white hover:text-bone-white transition-colors disabled:opacity-50"
              >
                {generating ? '...' : 'Auto Generate'}
              </button>
            </div>
          </div>

          {/* Discount Type & Value */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Discount Type</label>
              <select 
                value={data.discount_type} 
                onChange={(e) => setData({ ...data, discount_type: e.target.value })}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">
                Discount Value {data.discount_type === 'percentage' ? '(%)' : '(₹)'}
              </label>
              <input 
                type="number" 
                value={data.discount_value} 
                onChange={(e) => setData({ ...data, discount_value: parseInt(e.target.value) || 0 })}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none" 
              />
            </div>
          </div>

          {/* Cart Value & Max Discount */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Min Order Value (₹)</label>
              <input 
                type="number" 
                value={data.min_cart_value} 
                onChange={(e) => setData({ ...data, min_cart_value: parseInt(e.target.value) || 0 })}
                placeholder="0 for no minimum"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" 
              />
            </div>
            {data.discount_type === 'percentage' && (
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Max Discount Cap (₹)</label>
                <input 
                  type="number" 
                  value={data.max_discount_cap || ''} 
                  onChange={(e) => setData({ ...data, max_discount_cap: parseInt(e.target.value) || null })}
                  placeholder="No cap"
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" 
                />
              </div>
            )}
          </div>

          {/* Usage Limits */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Total Usage Limit</label>
              <input 
                type="number" 
                value={data.max_uses || ''} 
                onChange={(e) => setData({ ...data, max_uses: parseInt(e.target.value) || null })}
                placeholder="Unlimited"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Uses Per Customer</label>
              <input 
                type="number" 
                value={data.max_uses_per_user || ''} 
                onChange={(e) => setData({ ...data, max_uses_per_user: parseInt(e.target.value) || null })}
                placeholder="Unlimited"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" 
              />
            </div>
          </div>

          {/* Validity Period */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Start Date & Time</label>
              <input 
                type="datetime-local" 
                value={data.valid_from ? data.valid_from.slice(0, 16) : ''} 
                onChange={(e) => setData({ ...data, valid_from: e.target.value ? new Date(e.target.value).toISOString() : '' })}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">End Date & Time</label>
              <input 
                type="datetime-local" 
                value={data.valid_until ? data.valid_until.slice(0, 16) : ''} 
                onChange={(e) => setData({ ...data, valid_until: e.target.value ? new Date(e.target.value).toISOString() : '' })}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none" 
              />
            </div>
          </div>

          {/* Restrictions */}
          <div className="space-y-3">
            <p className="text-xs text-ash-grey uppercase">Restrictions</p>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={data.first_order_only} 
                  onChange={(e) => setData({ ...data, first_order_only: e.target.checked })}
                  className="w-4 h-4 accent-bone-white" 
                />
                <span className="text-sm">First Order Only</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={data.one_per_order} 
                  onChange={(e) => setData({ ...data, one_per_order: e.target.checked })}
                  className="w-4 h-4 accent-bone-white" 
                />
                <span className="text-sm">One Per Order</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={data.is_active} 
                  onChange={(e) => setData({ ...data, is_active: e.target.checked })}
                  className="w-4 h-4 accent-bone-white" 
                />
                <span className="text-sm">Active</span>
              </label>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Description (Admin Notes)</label>
            <textarea 
              value={data.description} 
              onChange={(e) => setData({ ...data, description: e.target.value })}
              rows={2}
              placeholder="e.g., Summer sale discount for new customers"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" 
            />
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4 border-t border-ash-grey/20">
            <button
              onClick={() => onSave(data)}
              className="flex-1 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige transition-all"
            >
              {coupon ? 'Update Coupon' : 'Create Coupon'}
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase hover:border-bone-white hover:text-bone-white transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const OrderModal = ({ order, deliveryPartners, onUpdate, onClose }) => {
  const [status, setStatus] = useState(order.status);
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '');
  const [courier, setCourier] = useState(order.courier || '');
  return (
    <Modal title="Update Order" onClose={onClose}>
      <div><p className="text-xs text-ash-grey uppercase mb-1">Order ID</p><p className="font-bold">{order.id}</p></div>
      <Select label="Status" value={status} onChange={setStatus} options={[
        { value: 'pending', label: 'Pending' },
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'shipped', label: 'Shipped' },
        { value: 'delivered', label: 'Delivered' },
        { value: 'cancelled', label: 'Cancelled' }
      ]} />
      {(status === 'shipped' || status === 'delivered') && (
        <>
          <Select label="Courier" value={courier} onChange={setCourier} options={[{ value: '', label: 'Select Courier' }, ...deliveryPartners.map(dp => ({ value: dp.code, label: dp.name }))]} />
          <Input label="Tracking Number" value={trackingNumber} onChange={setTrackingNumber} placeholder="Enter tracking number" />
        </>
      )}
      <ModalActions onSave={() => onUpdate(order.id, status, { tracking_number: trackingNumber, courier })} onClose={onClose} saveLabel="Update" />
    </Modal>
  );
};

// ============= Form Components =============
const Modal = ({ title, children, onClose }) => (
  <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
    <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-lg">
      <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
        <h2 className="font-syne font-bold text-lg uppercase">{title}</h2>
        <button onClick={onClose} className="text-ash-grey hover:text-bone-white"><X className="w-6 h-6" /></button>
      </div>
      <div className="p-4 space-y-4">{children}</div>
    </div>
  </div>
);

const ModalActions = ({ onSave, onClose, saveLabel = 'Save' }) => (
  <div className="flex gap-4 pt-4">
    <button onClick={onSave} className="flex-1 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige">{saveLabel}</button>
    <button onClick={onClose} className="px-6 py-3 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase hover:border-bone-white hover:text-bone-white">Cancel</button>
  </div>
);

const Input = ({ label, type = 'text', value, onChange, placeholder, required }) => (
  <div>
    {label && <label className="block text-xs text-ash-grey uppercase mb-2">{label}</label>}
    <input type={type} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" />
  </div>
);

const Textarea = ({ label, value, onChange, rows = 3, placeholder }) => (
  <div>
    {label && <label className="block text-xs text-ash-grey uppercase mb-2">{label}</label>}
    <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none" />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div>
    {label && <label className="block text-xs text-ash-grey uppercase mb-2">{label}</label>}
    <select value={value || ''} onChange={(e) => onChange(e.target.value)} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none">
      {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  </div>
);

const Checkbox = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 cursor-pointer">
    <input type="checkbox" checked={checked || false} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-bone-white" />
    <span className="text-sm">{label}</span>
  </label>
);

// Helper
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

// Security Tab Component
const SecurityTab = () => {
  const [activeSection, setActiveSection] = useState('password');
  const [adminUsers, setAdminUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [roles, setRoles] = useState({});
  const [loading, setLoading] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [passwordForm, setPasswordForm] = useState({ current: '', new_password: '', confirm: '' });
  const [newUserForm, setNewUserForm] = useState({ email: '', password: '', name: '', role: 'order_manager' });
  
  // 2FA State
  const [twoFAStatus, setTwoFAStatus] = useState({ enabled: false });
  const [twoFASetupData, setTwoFASetupData] = useState(null);
  const [twoFAToken, setTwoFAToken] = useState('');
  const [twoFALoading, setTwoFALoading] = useState(false);
  
  // Blocked IPs State
  const [blockedIPs, setBlockedIPs] = useState([]);
  
  // Security Status State
  const [securityStatus, setSecurityStatus] = useState(null);

  useEffect(() => {
    if (activeSection === 'users') {
      fetchAdminUsers();
      fetchRoles();
    }
    if (activeSection === 'activity') {
      fetchActivityLogs();
    }
    if (activeSection === 'password') {
      fetchCurrentPassword();
    }
    if (activeSection === '2fa') {
      fetch2FAStatus();
    }
    if (activeSection === 'blocked') {
      fetchBlockedIPs();
    }
    if (activeSection === 'status') {
      fetchSecurityStatus();
    }
  }, [activeSection]);

  const fetchAdminUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setAdminUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch admin users:', error);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await axios.get(`${API}/admin/roles`);
      setRoles(response.data);
    } catch (error) {
      console.error('Failed to fetch roles:', error);
    }
  };

  const fetchActivityLogs = async () => {
    try {
      const response = await axios.get(`${API}/admin/activity-logs?limit=50`);
      setActivityLogs(response.data);
    } catch (error) {
      console.error('Failed to fetch activity logs:', error);
    }
  };

  const fetchCurrentPassword = async () => {
    try {
      const response = await axios.get(`${API}/admin/current-password`);
      setCurrentPassword(response.data.current_password);
    } catch (error) {
      console.error('Failed to fetch current password:', error);
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.new_password !== passwordForm.confirm) {
      toast.error('Passwords do not match');
      return;
    }
    if (passwordForm.new_password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await axios.put(`${API}/admin/change-password`, {
        current_password: passwordForm.current,
        new_password: passwordForm.new_password
      });
      toast.success('Password changed successfully');
      setPasswordForm({ current: '', new_password: '', confirm: '' });
      fetchCurrentPassword();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async () => {
    if (!newUserForm.email || !newUserForm.password) {
      toast.error('Email and password required');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API}/admin/users`, newUserForm);
      toast.success('Admin user created');
      setShowUserModal(false);
      setNewUserForm({ email: '', password: '', name: '', role: 'order_manager' });
      fetchAdminUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this admin user?')) return;
    try {
      await axios.delete(`${API}/admin/users/${userId}`);
      toast.success('User deleted');
      fetchAdminUsers();
    } catch (error) {
      toast.error('Failed to delete user');
    }
  };

  const handleToggleUser = async (user) => {
    try {
      await axios.put(`${API}/admin/users/${user.id}`, { is_active: !user.is_active });
      toast.success(user.is_active ? 'User deactivated' : 'User activated');
      fetchAdminUsers();
    } catch (error) {
      toast.error('Failed to update user');
    }
  };

  // 2FA Functions
  const fetch2FAStatus = async () => {
    try {
      const response = await axios.get(`${API}/admin/2fa/status`);
      setTwoFAStatus(response.data);
    } catch (error) {
      console.error('Failed to fetch 2FA status:', error);
    }
  };

  const setup2FA = async () => {
    setTwoFALoading(true);
    try {
      const response = await axios.post(`${API}/admin/2fa/setup`);
      setTwoFASetupData(response.data);
      toast.success('Scan the QR code with your authenticator app');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to setup 2FA');
    } finally {
      setTwoFALoading(false);
    }
  };

  const verify2FA = async () => {
    if (!twoFAToken || twoFAToken.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }
    setTwoFALoading(true);
    try {
      await axios.post(`${API}/admin/2fa/verify`, { token: twoFAToken });
      toast.success('2FA enabled successfully!');
      setTwoFASetupData(null);
      setTwoFAToken('');
      fetch2FAStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid verification code');
    } finally {
      setTwoFALoading(false);
    }
  };

  const disable2FA = async () => {
    if (!twoFAToken || twoFAToken.length !== 6) {
      toast.error('Please enter your current 2FA code to disable');
      return;
    }
    if (!window.confirm('Are you sure you want to disable 2FA? This will make your account less secure.')) return;
    setTwoFALoading(true);
    try {
      await axios.post(`${API}/admin/2fa/disable`, { token: twoFAToken });
      toast.success('2FA disabled');
      setTwoFAToken('');
      fetch2FAStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to disable 2FA');
    } finally {
      setTwoFALoading(false);
    }
  };

  // Blocked IPs Functions
  const fetchBlockedIPs = async () => {
    try {
      const response = await axios.get(`${API}/admin/security/blocked-ips`);
      setBlockedIPs(response.data);
    } catch (error) {
      console.error('Failed to fetch blocked IPs:', error);
    }
  };

  const unblockIP = async (ip) => {
    if (!window.confirm(`Unblock IP ${ip}?`)) return;
    try {
      await axios.post(`${API}/admin/security/unblock-ip`, { ip });
      toast.success(`IP ${ip} unblocked`);
      fetchBlockedIPs();
    } catch (error) {
      toast.error('Failed to unblock IP');
    }
  };

  // Security Status Functions
  const fetchSecurityStatus = async () => {
    try {
      const response = await axios.get(`${API}/security/status`);
      setSecurityStatus(response.data);
    } catch (error) {
      console.error('Failed to fetch security status:', error);
    }
  };

  return (
    <div className="space-y-6" data-testid="security-tab">
      <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Security & Access</h2>

      {/* Section Tabs */}
      <div className="flex gap-4 border-b border-ash-grey/20 overflow-x-auto">
        {['password', '2fa', 'users', 'blocked', 'activity', 'status'].map(section => (
          <button key={section} onClick={() => setActiveSection(section)} className={`pb-3 px-2 text-sm uppercase whitespace-nowrap ${activeSection === section ? 'text-bone-white border-b-2 border-bone-white' : 'text-ash-grey'}`} data-testid={`security-section-${section}`}>
            {section === 'activity' ? 'Activity Logs' : section === 'users' ? 'Admin Users' : section === '2fa' ? '2FA Setup' : section === 'blocked' ? 'Blocked IPs' : section === 'status' ? 'Security Status' : 'Password'}
          </button>
        ))}
      </div>

      {/* Password Section */}
      {activeSection === 'password' && (
        <div className="space-y-6">
          {/* Current Password Display */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Key className="w-5 h-5" /> Current Admin Password</h3>
            <div className="flex items-center gap-4">
              <code className="bg-dheet-black border border-ash-grey/30 px-4 py-2 font-mono text-lg">{currentPassword || '***'}</code>
              <button onClick={() => {navigator.clipboard.writeText(currentPassword); toast.success('Copied!');}} className="text-ash-grey hover:text-bone-white"><Copy className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-ash-grey mt-2">This is the master admin password. Keep it secure.</p>
          </div>

          {/* Change Password Form */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
            <h3 className="font-bold text-lg mb-4">Change Password</h3>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Current Password</label>
                <input type="password" value={passwordForm.current} onChange={(e) => setPasswordForm({...passwordForm, current: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">New Password</label>
                <input type="password" value={passwordForm.new_password} onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Confirm New Password</label>
                <input type="password" value={passwordForm.confirm} onChange={(e) => setPasswordForm({...passwordForm, confirm: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
              </div>
              <button onClick={handleChangePassword} disabled={loading} className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50">
                {loading ? 'Changing...' : 'Change Password'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Users Section */}
      {activeSection === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-ash-grey">Manage admin users and their roles</p>
            <button onClick={() => setShowUserModal(true)} className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase">
              <Plus className="w-4 h-4" /> Add User
            </button>
          </div>

          {/* Users List */}
          <div className="space-y-3">
            {adminUsers.map(user => (
              <div key={user.id} className="bg-ash-grey/10 border border-ash-grey/20 p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold">{user.name || user.email}</p>
                  <p className="text-sm text-ash-grey">{user.email}</p>
                  <span className={`text-xs px-2 py-1 mt-1 inline-block ${user.role === 'super_admin' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'}`}>
                    {roles[user.role]?.name || user.role}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleToggleUser(user)} className={`px-3 py-1 text-xs ${user.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button onClick={() => handleDeleteUser(user.id)} className="text-red-400 hover:text-red-300 p-2">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {adminUsers.length === 0 && (
              <p className="text-center text-ash-grey py-8">No admin users created yet. Use master password to login.</p>
            )}
          </div>

          {/* Create User Modal */}
          {showUserModal && (
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
              <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-md">
                <div className="p-4 border-b border-ash-grey/20 flex justify-between items-center">
                  <h3 className="font-bold uppercase">Create Admin User</h3>
                  <button onClick={() => setShowUserModal(false)}><X className="w-5 h-5" /></button>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Name</label>
                    <input type="text" value={newUserForm.name} onChange={(e) => setNewUserForm({...newUserForm, name: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
                  </div>
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Email</label>
                    <input type="email" value={newUserForm.email} onChange={(e) => setNewUserForm({...newUserForm, email: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
                  </div>
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Password</label>
                    <input type="password" value={newUserForm.password} onChange={(e) => setNewUserForm({...newUserForm, password: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white" />
                  </div>
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Role</label>
                    <select value={newUserForm.role} onChange={(e) => setNewUserForm({...newUserForm, role: e.target.value})} className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white">
                      {Object.entries(roles).map(([key, role]) => (
                        <option key={key} value={key}>{role.name}</option>
                      ))}
                    </select>
                  </div>
                  <button onClick={handleCreateUser} disabled={loading} className="w-full bg-bone-white text-dheet-black py-3 text-sm font-bold uppercase">
                    {loading ? 'Creating...' : 'Create User'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Activity Logs Section */}
      {activeSection === 'activity' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-ash-grey">Recent admin activity</p>
            <button onClick={fetchActivityLogs} className="text-ash-grey hover:text-bone-white"><RefreshCw className="w-4 h-4" /></button>
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {activityLogs.map(log => (
              <div key={log.id} className="bg-ash-grey/10 border border-ash-grey/20 p-3 flex items-start gap-3">
                <Activity className="w-4 h-4 text-ash-grey mt-1 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{log.user}</span>
                    <span className="text-xs px-2 py-0.5 bg-ash-grey/20">{log.action}</span>
                  </div>
                  <p className="text-sm text-ash-grey truncate">{log.details}</p>
                  <p className="text-xs text-ash-grey/60">{new Date(log.timestamp).toLocaleString()}</p>
                </div>
              </div>
            ))}
            {activityLogs.length === 0 && (
              <p className="text-center text-ash-grey py-8">No activity logs yet</p>
            )}
          </div>
        </div>
      )}

      {/* 2FA Section */}
      {activeSection === '2fa' && (
        <div className="space-y-6" data-testid="2fa-section">
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 md:p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-6 h-6 text-bone-white" />
              <div>
                <h3 className="font-bold text-lg">Two-Factor Authentication</h3>
                <p className="text-sm text-ash-grey">Add an extra layer of security to your admin account</p>
              </div>
            </div>

            {/* Current Status */}
            <div className="flex items-center gap-3 mb-6">
              <span className="text-sm text-ash-grey">Status:</span>
              {twoFAStatus.enabled ? (
                <span className="px-3 py-1 bg-green-500/20 text-green-400 text-sm font-medium flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Enabled
                </span>
              ) : (
                <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> Not Enabled
                </span>
              )}
            </div>

            {/* Setup Flow - If 2FA is not enabled */}
            {!twoFAStatus.enabled && !twoFASetupData && (
              <div className="space-y-4">
                <p className="text-sm text-ash-grey">
                  Two-factor authentication adds an extra layer of security by requiring a verification code from your authenticator app when logging in.
                </p>
                <button 
                  onClick={setup2FA} 
                  disabled={twoFALoading}
                  className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
                  data-testid="setup-2fa-btn"
                >
                  {twoFALoading ? 'Setting up...' : 'Setup 2FA'}
                </button>
              </div>
            )}

            {/* QR Code and Verification - After setup initiated */}
            {!twoFAStatus.enabled && twoFASetupData && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* QR Code */}
                  <div className="bg-bone-white p-4 rounded-lg">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(twoFASetupData.provisioning_uri)}`}
                      alt="2FA QR Code"
                      className="w-full max-w-[200px] mx-auto"
                      data-testid="2fa-qr-code"
                    />
                  </div>
                  
                  {/* Manual Entry */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-sm mb-2">Cannot scan? Enter manually:</h4>
                      <div className="flex items-center gap-2">
                        <code className="bg-dheet-black border border-ash-grey/30 px-3 py-2 text-xs font-mono break-all flex-1">
                          {twoFASetupData.secret}
                        </code>
                        <button 
                          onClick={() => {navigator.clipboard.writeText(twoFASetupData.secret); toast.success('Secret copied!');}}
                          className="text-ash-grey hover:text-bone-white p-2"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="text-sm text-ash-grey">
                      <p className="mb-2">1. Open your authenticator app (Google Authenticator, Authy, etc.)</p>
                      <p className="mb-2">2. Scan the QR code or enter the secret manually</p>
                      <p>3. Enter the 6-digit code below to verify</p>
                    </div>
                  </div>
                </div>

                {/* Verification Input */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Enter 6-digit code from authenticator</label>
                    <input 
                      type="text" 
                      value={twoFAToken}
                      onChange={(e) => setTwoFAToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full max-w-xs bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-2xl text-bone-white text-center tracking-widest font-mono"
                      data-testid="2fa-token-input"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={verify2FA} 
                      disabled={twoFALoading || twoFAToken.length !== 6}
                      className="bg-green-600 text-white px-6 py-3 text-sm font-bold uppercase hover:bg-green-700 disabled:opacity-50"
                      data-testid="verify-2fa-btn"
                    >
                      {twoFALoading ? 'Verifying...' : 'Verify & Enable'}
                    </button>
                    <button 
                      onClick={() => {setTwoFASetupData(null); setTwoFAToken('');}}
                      className="bg-ash-grey/20 text-ash-grey px-6 py-3 text-sm font-bold uppercase hover:text-bone-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Disable 2FA - If enabled */}
            {twoFAStatus.enabled && (
              <div className="space-y-4">
                <p className="text-sm text-ash-grey">
                  2FA is currently enabled on your account. To disable it, enter your current authenticator code below.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-2">Current 2FA Code</label>
                    <input 
                      type="text" 
                      value={twoFAToken}
                      onChange={(e) => setTwoFAToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-lg text-bone-white text-center tracking-widest font-mono w-40"
                      data-testid="2fa-disable-input"
                    />
                  </div>
                  <button 
                    onClick={disable2FA} 
                    disabled={twoFALoading || twoFAToken.length !== 6}
                    className="bg-red-600/20 text-red-400 border border-red-600/30 px-6 py-3 text-sm font-bold uppercase hover:bg-red-600/30 disabled:opacity-50"
                    data-testid="disable-2fa-btn"
                  >
                    {twoFALoading ? 'Disabling...' : 'Disable 2FA'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Blocked IPs Section */}
      {activeSection === 'blocked' && (
        <div className="space-y-4" data-testid="blocked-ips-section">
          <div className="flex justify-between items-center">
            <p className="text-sm text-ash-grey">IP addresses blocked due to suspicious activity or too many failed login attempts</p>
            <button onClick={fetchBlockedIPs} className="text-ash-grey hover:text-bone-white">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {blockedIPs.length > 0 ? (
            <div className="space-y-2">
              {blockedIPs.map((item, idx) => (
                <div key={idx} className="bg-ash-grey/10 border border-ash-grey/20 p-4 flex items-center justify-between">
                  <div>
                    <p className="font-mono font-bold">{item.ip}</p>
                    <p className="text-sm text-ash-grey">{item.reason || 'Too many failed attempts'}</p>
                    {item.blocked_at && (
                      <p className="text-xs text-ash-grey/60">Blocked: {new Date(item.blocked_at).toLocaleString()}</p>
                    )}
                  </div>
                  <button 
                    onClick={() => unblockIP(item.ip)}
                    className="bg-green-600/20 text-green-400 border border-green-600/30 px-4 py-2 text-xs uppercase hover:bg-green-600/30"
                    data-testid={`unblock-ip-${item.ip}`}
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-ash-grey/10 border border-ash-grey/20 p-8 text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <p className="text-lg font-bold mb-1">No Blocked IPs</p>
              <p className="text-sm text-ash-grey">All clear! No IP addresses are currently blocked.</p>
            </div>
          )}
        </div>
      )}

      {/* Security Status Section */}
      {activeSection === 'status' && (
        <div className="space-y-4" data-testid="security-status-section">
          <p className="text-sm text-ash-grey">Overview of security features enabled on your store</p>

          {securityStatus ? (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(securityStatus).map(([key, value]) => (
                <div key={key} className="bg-ash-grey/10 border border-ash-grey/20 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm uppercase font-medium">{key.replace(/_/g, ' ')}</span>
                    {value ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-400" />
                    )}
                  </div>
                  <p className={`text-sm ${value ? 'text-green-400' : 'text-red-400'}`}>
                    {value ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-ash-grey">Loading security status...</div>
          )}

          {/* Security Best Practices */}
          <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 md:p-6 mt-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" /> Security Best Practices
            </h3>
            <ul className="space-y-3 text-sm text-ash-grey">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Enable Two-Factor Authentication (2FA) for all admin accounts</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Use strong, unique passwords with at least 12 characters</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Regularly review activity logs for suspicious activity</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Monitor and manage blocked IPs to prevent unauthorized access</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Limit admin user accounts to only those who need access</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
