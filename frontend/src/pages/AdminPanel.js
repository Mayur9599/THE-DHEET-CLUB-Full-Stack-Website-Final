import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Save, X, Plus, Trash2, Upload, LogOut, Lock, Edit2, Package, Image as ImageIcon,
  LayoutDashboard, ShoppingBag, ClipboardList, RotateCcw, Search, Filter, ChevronDown,
  Eye, EyeOff, Copy, TrendingUp, AlertCircle, CheckCircle, Clock, Truck, XCircle
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Order status colors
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
  
  // Dashboard data
  const [dashboardData, setDashboardData] = useState(null);
  
  // Products
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState({ category: '', status: '', stock: '' });
  
  // Orders
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Returns
  const [returns, setReturns] = useState([]);
  const [returnFilter, setReturnFilter] = useState('');
  const [selectedReturn, setSelectedReturn] = useState(null);
  
  // Category management
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  
  const [newProduct, setNewProduct] = useState({
    name: '',
    collection: 'Oversized T-Shirts',
    category: 'Oversized T-Shirts',
    fit_type: 'Oversized',
    price: 0,
    description: '',
    fabric: '',
    fit: '',
    philosophy: '',
    care: '',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 },
    images: [],
    featured: false,
    bestseller: false,
    limited: false,
    status: 'active',
    sku: '',
    type: ''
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
    setProducts([]);
    setOrders([]);
    setReturns([]);
    toast.success('Logged out');
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchDashboard(),
        fetchProducts(),
        fetchCategories(),
        fetchOrders(),
        fetchReturns()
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

  // Product handlers
  const handleImageUpload = async (e, productId = null) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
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
        setNewProduct(prev => ({
          ...prev,
          images: [...prev.images, response.data.url]
        }));
      }
      
      toast.success('Image uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUpdateProduct = async (productId, updates) => {
    try {
      await axios.put(`${API}/admin/products/${productId}`, updates);
      toast.success('Product updated');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to update product');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    
    try {
      await axios.delete(`${API}/admin/products/${productId}`);
      toast.success('Product deleted');
      fetchProducts();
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
      toast.success('Product created successfully');
      setShowAddForm(false);
      setNewProduct({
        name: '',
        collection: 'Oversized T-Shirts',
        category: 'Oversized T-Shirts',
        fit_type: 'Oversized',
        price: 0,
        description: '',
        fabric: '',
        fit: '',
        philosophy: '',
        care: '',
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        stock: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 },
        images: [],
        featured: false,
        bestseller: false,
        limited: false,
        status: 'active',
        sku: '',
        type: ''
      });
      fetchProducts();
    } catch (error) {
      toast.error('Failed to create product');
    }
  };

  const removeImage = (productId, imageIndex) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      const updatedImages = product.images.filter((_, idx) => idx !== imageIndex);
      handleUpdateProduct(productId, { images: updatedImages });
    }
  };

  const removeNewProductImage = (index) => {
    setNewProduct(prev => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index)
    }));
  };

  // Order handlers
  const handleUpdateOrderStatus = async (orderId, status, tracking = {}) => {
    try {
      await axios.put(`${API}/admin/orders/${orderId}`, { 
        status, 
        tracking_number: tracking.tracking_number,
        courier: tracking.courier
      });
      toast.success('Order updated');
      fetchOrders();
      fetchDashboard();
      setSelectedOrder(null);
    } catch (error) {
      toast.error('Failed to update order');
    }
  };

  // Return handlers
  const handleUpdateReturnStatus = async (returnId, status, notes = '') => {
    try {
      await axios.put(`${API}/admin/returns/${returnId}`, { status, admin_notes: notes });
      toast.success('Return updated');
      fetchReturns();
      setSelectedReturn(null);
    } catch (error) {
      toast.error('Failed to update return');
    }
  };

  // Category handlers
  const handleSaveCategory = async (categoryData) => {
    try {
      if (editingCategory) {
        await axios.put(`${API}/admin/categories/${editingCategory.id}`, categoryData);
        toast.success('Category updated');
      } else {
        await axios.post(`${API}/admin/categories`, categoryData);
        toast.success('Category created');
      }
      fetchCategories();
      setShowCategoryModal(false);
      setEditingCategory(null);
    } catch (error) {
      toast.error('Failed to save category');
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await axios.delete(`${API}/admin/categories/${categoryId}`);
      toast.success('Category deleted');
      fetchCategories();
    } catch (error) {
      toast.error('Failed to delete category');
    }
  };

  // Login Screen - Dark Theme
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-dheet-black flex items-center justify-center px-4 py-32" data-testid="admin-login-screen">
        <div className="w-full max-w-md">
          <div className="text-center mb-12">
            <Lock className="w-16 h-16 mx-auto mb-6 text-bone-white" />
            <h1 className="font-syne font-bold text-3xl uppercase tracking-tight mb-2 text-bone-white">
              Admin Panel
            </h1>
            <p className="text-sm text-ash-grey uppercase tracking-widest">THE DHEET CLUB</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6" data-testid="admin-login-form">
            <div>
              <input
                type="password"
                placeholder="ADMIN PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-bone-white"
                data-testid="admin-password-input"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-bone-white text-dheet-black px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95 disabled:opacity-50"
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

  // Navigation tabs config
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: ShoppingBag },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'returns', label: 'Returns', icon: RotateCcw }
  ];

  return (
    <div className="min-h-screen bg-dheet-black text-bone-white pb-20 md:pb-8" data-testid="admin-panel">
      {/* Top Header - Desktop */}
      <div className="hidden md:flex items-center justify-between px-6 py-4 border-b border-ash-grey/20">
        <h1 className="font-syne font-bold text-2xl uppercase tracking-tight">Admin Panel</h1>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-ash-grey hover:text-bone-white transition-colors text-sm"
          data-testid="admin-logout-button"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden md:flex border-b border-ash-grey/20">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === tab.id 
                ? 'text-bone-white border-b-2 border-bone-white' 
                : 'text-ash-grey hover:text-bone-white'
            }`}
            data-testid={`tab-${tab.id}`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="p-4 md:p-6">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6" data-testid="dashboard-tab">
            <h2 className="font-syne font-bold text-xl md:text-2xl uppercase mb-6">Dashboard Overview</h2>
            
            {dashboardData && (
              <>
                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 md:p-6">
                    <div className="flex items-center gap-3 mb-2">
                      <ShoppingBag className="w-5 h-5 text-ash-grey" />
                      <span className="text-xs text-ash-grey uppercase tracking-wider">Products</span>
                    </div>
                    <p className="font-syne font-bold text-2xl md:text-3xl">{dashboardData.total_products}</p>
                  </div>
                  
                  <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 md:p-6">
                    <div className="flex items-center gap-3 mb-2">
                      <Package className="w-5 h-5 text-ash-grey" />
                      <span className="text-xs text-ash-grey uppercase tracking-wider">Stock</span>
                    </div>
                    <p className="font-syne font-bold text-2xl md:text-3xl">{dashboardData.total_stock}</p>
                    {dashboardData.out_of_stock > 0 && (
                      <p className="text-xs text-red-400 mt-1">{dashboardData.out_of_stock} out of stock</p>
                    )}
                  </div>
                  
                  <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 md:p-6">
                    <div className="flex items-center gap-3 mb-2">
                      <ClipboardList className="w-5 h-5 text-ash-grey" />
                      <span className="text-xs text-ash-grey uppercase tracking-wider">Orders</span>
                    </div>
                    <p className="font-syne font-bold text-2xl md:text-3xl">{dashboardData.total_orders}</p>
                    {dashboardData.pending_orders > 0 && (
                      <p className="text-xs text-yellow-400 mt-1">{dashboardData.pending_orders} pending</p>
                    )}
                  </div>
                  
                  <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 md:p-6">
                    <div className="flex items-center gap-3 mb-2">
                      <TrendingUp className="w-5 h-5 text-ash-grey" />
                      <span className="text-xs text-ash-grey uppercase tracking-wider">Revenue</span>
                    </div>
                    <p className="font-syne font-bold text-2xl md:text-3xl">₹{dashboardData.total_revenue?.toLocaleString() || 0}</p>
                  </div>
                </div>

                {/* Returns Alert */}
                {dashboardData.pending_returns > 0 && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 p-4 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400" />
                    <span className="text-sm">{dashboardData.pending_returns} return requests pending</span>
                  </div>
                )}

                {/* Recent Orders */}
                {dashboardData.recent_orders?.length > 0 && (
                  <div>
                    <h3 className="font-syne font-bold text-lg uppercase mb-4">Recent Orders</h3>
                    <div className="space-y-2">
                      {dashboardData.recent_orders.slice(0, 5).map(order => (
                        <div key={order.id} className="bg-ash-grey/10 border border-ash-grey/20 p-4 flex items-center justify-between">
                          <div>
                            <p className="font-medium">{order.id}</p>
                            <p className="text-xs text-ash-grey">{order.address?.full_name}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">₹{order.total_amount}</p>
                            <span className={`text-xs px-2 py-1 border ${ORDER_STATUS_COLORS[order.status] || 'bg-ash-grey/20 text-ash-grey border-ash-grey/30'}`}>
                              {order.status?.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div className="space-y-6" data-testid="products-tab">
            {/* Header & Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Products</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowCategoryModal(true)}
                  className="flex items-center gap-2 border border-ash-grey/30 text-bone-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ash-grey/10 transition-all"
                  data-testid="manage-categories-button"
                >
                  Categories
                </button>
                <button
                  onClick={() => setShowAddForm(true)}
                  className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-sand-beige transition-all"
                  data-testid="add-product-button"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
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
                  data-testid="product-search-input"
                />
              </div>
              <select
                value={productFilter.category}
                onChange={(e) => { setProductFilter({...productFilter, category: e.target.value}); fetchProducts(); }}
                className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
              <select
                value={productFilter.status}
                onChange={(e) => { setProductFilter({...productFilter, status: e.target.value}); fetchProducts(); }}
                className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
              >
                <option value="">All Status</option>
                <option value="active">Live</option>
                <option value="hidden">Hidden</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>

            {/* Products List */}
            <div className="space-y-4">
              {products.length === 0 ? (
                <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
                  <Package className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
                  <p className="text-ash-grey mb-4">No products found</p>
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-xs font-bold uppercase tracking-widest"
                  >
                    <Plus className="w-4 h-4" />
                    Add First Product
                  </button>
                </div>
              ) : (
                products.map((product) => (
                  <div key={product.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4" data-testid={`product-${product.id}`}>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      {/* Image */}
                      <div className="md:col-span-2">
                        <div className="flex gap-2 flex-wrap">
                          {product.images?.slice(0, 2).map((img, idx) => (
                            <div key={idx} className="relative w-16 h-20 bg-ash-grey/20 group">
                              <img src={img} alt="" className="w-full h-full object-cover" />
                              <button
                                onClick={() => removeImage(product.id, idx)}
                                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <label className="w-16 h-20 border border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-bone-white transition-colors">
                            <Upload className="w-4 h-4 text-ash-grey" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleImageUpload(e, product.id)}
                              className="hidden"
                              disabled={uploadingImage}
                            />
                          </label>
                        </div>
                      </div>

                      {/* Info */}
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          defaultValue={product.name}
                          onBlur={(e) => handleUpdateProduct(product.id, { name: e.target.value })}
                          className="font-syne font-bold text-lg bg-transparent border-b border-transparent hover:border-ash-grey/30 focus:border-bone-white w-full focus:outline-none mb-2"
                        />
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-ash-grey text-sm">SKU:</span>
                          <input
                            type="text"
                            defaultValue={product.sku || product.id}
                            onBlur={(e) => handleUpdateProduct(product.id, { sku: e.target.value })}
                            className="text-sm bg-transparent border-b border-transparent hover:border-ash-grey/30 focus:border-bone-white focus:outline-none"
                          />
                        </div>
                        <select
                          value={product.category || product.collection || ''}
                          onChange={(e) => handleUpdateProduct(product.id, { category: e.target.value, collection: e.target.value })}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white focus:outline-none mb-2"
                        >
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                          ))}
                        </select>
                        <textarea
                          defaultValue={product.description || ''}
                          onBlur={(e) => handleUpdateProduct(product.id, { description: e.target.value })}
                          placeholder="Product description..."
                          rows={2}
                          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white placeholder:text-ash-grey focus:outline-none"
                        />
                      </div>

                      {/* Price & Status */}
                      <div className="md:col-span-2">
                        <div className="flex items-center gap-1 mb-3">
                          <span className="text-ash-grey">₹</span>
                          <input
                            type="number"
                            defaultValue={product.price}
                            onBlur={(e) => handleUpdateProduct(product.id, { price: parseInt(e.target.value) })}
                            className="w-24 bg-transparent border-b border-ash-grey/30 px-1 py-1 text-lg font-bold focus:border-bone-white focus:outline-none"
                          />
                        </div>
                        <select
                          value={product.status || 'active'}
                          onChange={(e) => handleUpdateProduct(product.id, { status: e.target.value })}
                          className={`w-full text-xs px-3 py-2 border font-bold uppercase ${
                            product.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                            product.status === 'hidden' ? 'bg-ash-grey/20 text-ash-grey border-ash-grey/30' :
                            'bg-red-500/20 text-red-400 border-red-500/30'
                          }`}
                        >
                          <option value="active">Live</option>
                          <option value="hidden">Hidden</option>
                          <option value="out_of_stock">Out of Stock</option>
                        </select>
                        <div className="flex flex-wrap gap-2 mt-3">
                          <label className="flex items-center gap-1 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={product.featured || false}
                              onChange={(e) => handleUpdateProduct(product.id, { featured: e.target.checked })}
                              className="w-3 h-3 accent-bone-white"
                            />
                            Featured
                          </label>
                          <label className="flex items-center gap-1 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={product.bestseller || false}
                              onChange={(e) => handleUpdateProduct(product.id, { bestseller: e.target.checked })}
                              className="w-3 h-3 accent-bone-white"
                            />
                            Bestseller
                          </label>
                        </div>
                      </div>

                      {/* Stock */}
                      <div className="md:col-span-2">
                        <p className="text-xs text-ash-grey uppercase tracking-wider mb-2">Stock</p>
                        <div className="grid grid-cols-5 gap-1">
                          {(product.sizes || ['S', 'M', 'L', 'XL', 'XXL']).map((size) => (
                            <div key={size} className="text-center">
                              <p className="text-xs text-ash-grey mb-1">{size}</p>
                              <input
                                type="number"
                                defaultValue={product.stock?.[size] || 0}
                                onBlur={(e) => handleUpdateProduct(product.id, { 
                                  stock: { ...product.stock, [size]: parseInt(e.target.value) || 0 }
                                })}
                                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-1 py-1 text-xs text-center focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="md:col-span-2 flex md:flex-col gap-2 justify-end">
                        <button
                          onClick={() => handleDuplicateProduct(product.id)}
                          className="flex items-center justify-center gap-1 border border-ash-grey/30 text-ash-grey px-3 py-2 text-xs hover:border-bone-white hover:text-bone-white transition-all"
                          title="Duplicate"
                        >
                          <Copy className="w-4 h-4" />
                          <span className="hidden md:inline">Duplicate</span>
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="flex items-center justify-center gap-1 border border-red-500/30 text-red-400 px-3 py-2 text-xs hover:bg-red-500/20 transition-all"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="hidden md:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-6" data-testid="orders-tab">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Orders</h2>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
                <input
                  type="text"
                  placeholder="Search by order ID, name, phone..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchOrders()}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none"
                  data-testid="order-search-input"
                />
              </div>
              <select
                value={orderFilter}
                onChange={(e) => { setOrderFilter(e.target.value); fetchOrders(); }}
                className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Orders List */}
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
                  <ClipboardList className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
                  <p className="text-ash-grey">No orders found</p>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4" data-testid={`order-${order.id}`}>
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <p className="font-syne font-bold text-lg">{order.id}</p>
                          <span className={`text-xs px-2 py-1 border ${ORDER_STATUS_COLORS[order.status] || 'bg-ash-grey/20 text-ash-grey border-ash-grey/30'}`}>
                            {order.status?.toUpperCase()}
                          </span>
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
                            {order.cod_balance > 0 && (
                              <p className="text-xs text-yellow-400">COD Balance: ₹{order.cod_balance}</p>
                            )}
                          </div>
                        </div>
                        
                        {/* Items */}
                        <div className="mt-4 pt-4 border-t border-ash-grey/20">
                          <p className="text-ash-grey text-xs uppercase mb-2">Items ({order.items?.length})</p>
                          <div className="flex flex-wrap gap-2">
                            {order.items?.map((item, idx) => (
                              <span key={idx} className="text-xs bg-ash-grey/10 px-2 py-1">
                                {item.name || item.product_id} × {item.quantity} ({item.size})
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Tracking info */}
                        {order.tracking_number && (
                          <div className="mt-4 pt-4 border-t border-ash-grey/20">
                            <p className="text-xs text-ash-grey">Tracking: <span className="text-bone-white">{order.tracking_number}</span> ({order.courier})</p>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="flex items-center justify-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase hover:bg-sand-beige transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                          Update
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Returns Tab */}
        {activeTab === 'returns' && (
          <div className="space-y-6" data-testid="returns-tab">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Returns</h2>
            </div>

            {/* Filter */}
            <div className="flex gap-4">
              <select
                value={returnFilter}
                onChange={(e) => { setReturnFilter(e.target.value); fetchReturns(); }}
                className="bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
              >
                <option value="">All Status</option>
                <option value="requested">Requested</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            {/* Returns List */}
            <div className="space-y-4">
              {returns.length === 0 ? (
                <div className="text-center py-16 border border-ash-grey/20 bg-ash-grey/5">
                  <RotateCcw className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
                  <p className="text-ash-grey">No return requests</p>
                </div>
              ) : (
                returns.map((ret) => (
                  <div key={ret.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4" data-testid={`return-${ret.id}`}>
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <p className="font-syne font-bold">{ret.id}</p>
                          <span className={`text-xs px-2 py-1 border ${RETURN_STATUS_COLORS[ret.status] || 'bg-ash-grey/20 text-ash-grey border-ash-grey/30'}`}>
                            {ret.status?.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-ash-grey mb-2">Order: {ret.order_id}</p>
                        <p className="text-sm"><span className="text-ash-grey">Reason:</span> {ret.reason}</p>
                        {ret.admin_notes && (
                          <p className="text-sm mt-2"><span className="text-ash-grey">Notes:</span> {ret.admin_notes}</p>
                        )}
                        <p className="text-xs text-ash-grey mt-2">{new Date(ret.created_at).toLocaleDateString()}</p>
                      </div>

                      <div className="flex flex-col gap-2">
                        {ret.status === 'requested' && (
                          <>
                            <button
                              onClick={() => handleUpdateReturnStatus(ret.id, 'approved')}
                              className="flex items-center justify-center gap-2 bg-green-500/20 text-green-400 border border-green-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-green-500/30 transition-all"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleUpdateReturnStatus(ret.id, 'rejected')}
                              className="flex items-center justify-center gap-2 bg-red-500/20 text-red-400 border border-red-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-red-500/30 transition-all"
                            >
                              <XCircle className="w-4 h-4" />
                              Reject
                            </button>
                          </>
                        )}
                        {ret.status === 'approved' && (
                          <button
                            onClick={() => handleUpdateReturnStatus(ret.id, 'refunded')}
                            className="flex items-center justify-center gap-2 bg-blue-500/20 text-blue-400 border border-blue-500/30 px-4 py-2 text-xs font-bold uppercase hover:bg-blue-500/30 transition-all"
                          >
                            Refunded
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-dheet-black border-t border-ash-grey/20 flex justify-around py-2 z-50">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center py-2 px-4 ${
              activeTab === tab.id ? 'text-bone-white' : 'text-ash-grey'
            }`}
            data-testid={`mobile-tab-${tab.id}`}
          >
            <tab.icon className="w-5 h-5 mb-1" />
            <span className="text-xs">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Add Product Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-4xl my-8" data-testid="add-product-modal">
            <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
              <h2 className="font-syne font-bold text-xl uppercase">Add New Product</h2>
              <button onClick={() => setShowAddForm(false)} className="text-ash-grey hover:text-bone-white" data-testid="close-add-modal">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="p-4 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">Product Name *</label>
                  <input
                    type="text"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    required
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none"
                    placeholder="e.g., SILENT POWER TEE"
                  />
                </div>
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">SKU</label>
                  <input
                    type="text"
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none"
                    placeholder="Auto-generated if empty"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">Price (₹) *</label>
                  <input
                    type="number"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: parseInt(e.target.value) || 0 })}
                    required
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none"
                    placeholder="1499"
                  />
                </div>
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">Category</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value, collection: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">Status</label>
                  <select
                    value={newProduct.status}
                    onChange={(e) => setNewProduct({ ...newProduct, status: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
                  >
                    <option value="active">Live</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Description</label>
                <textarea
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  rows={3}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none"
                  placeholder="Product description..."
                />
              </div>

              {/* Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">Fabric</label>
                  <input
                    type="text"
                    value={newProduct.fabric}
                    onChange={(e) => setNewProduct({ ...newProduct, fabric: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none"
                    placeholder="240 GSM Premium Cotton"
                  />
                </div>
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-2">Fit Details</label>
                  <input
                    type="text"
                    value={newProduct.fit}
                    onChange={(e) => setNewProduct({ ...newProduct, fit: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:border-bone-white focus:outline-none"
                    placeholder="Oversized, drop shoulders"
                  />
                </div>
              </div>

              {/* Stock */}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-4">Stock by Size</label>
                <div className="grid grid-cols-5 gap-4">
                  {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                    <div key={size}>
                      <label className="block text-center text-sm font-bold mb-2">{size}</label>
                      <input
                        type="number"
                        value={newProduct.stock[size] || 0}
                        onChange={(e) => setNewProduct({
                          ...newProduct,
                          stock: { ...newProduct.stock, [size]: parseInt(e.target.value) || 0 }
                        })}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center text-bone-white focus:border-bone-white focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Images */}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-4">Product Images</label>
                <div className="flex flex-wrap gap-4">
                  {newProduct.images.map((img, idx) => (
                    <div key={idx} className="relative w-20 h-24 bg-ash-grey/20">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeNewProductImage(idx)}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <label className="w-20 h-24 border border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-bone-white transition-colors">
                    <Upload className="w-5 h-5 text-ash-grey mb-1" />
                    <span className="text-xs text-ash-grey">Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e)}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProduct.featured}
                    onChange={(e) => setNewProduct({ ...newProduct, featured: e.target.checked })}
                    className="w-4 h-4 accent-bone-white"
                  />
                  <span className="text-sm">Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProduct.bestseller}
                    onChange={(e) => setNewProduct({ ...newProduct, bestseller: e.target.checked })}
                    className="w-4 h-4 accent-bone-white"
                  />
                  <span className="text-sm">Bestseller</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProduct.limited}
                    onChange={(e) => setNewProduct({ ...newProduct, limited: e.target.checked })}
                    className="w-4 h-4 accent-bone-white"
                  />
                  <span className="text-sm">Limited Drop</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4 border-t border-ash-grey/20">
                <button
                  type="submit"
                  className="flex-1 bg-bone-white text-dheet-black px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all"
                >
                  Create Product
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-8 py-4 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase tracking-widest hover:border-bone-white hover:text-bone-white transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Update Modal */}
      {selectedOrder && (
        <OrderUpdateModal 
          order={selectedOrder} 
          onClose={() => setSelectedOrder(null)}
          onUpdate={handleUpdateOrderStatus}
        />
      )}

      {/* Category Management Modal */}
      {showCategoryModal && (
        <CategoryModal
          categories={categories}
          editingCategory={editingCategory}
          onSave={handleSaveCategory}
          onDelete={handleDeleteCategory}
          onEdit={setEditingCategory}
          onClose={() => { setShowCategoryModal(false); setEditingCategory(null); }}
        />
      )}
    </div>
  );
};

// Order Update Modal Component
const OrderUpdateModal = ({ order, onClose, onUpdate }) => {
  const [status, setStatus] = useState(order.status);
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '');
  const [courier, setCourier] = useState(order.courier || '');

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <h2 className="font-syne font-bold text-lg uppercase">Update Order</h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="p-4 space-y-4">
          <div>
            <p className="text-xs text-ash-grey uppercase mb-1">Order ID</p>
            <p className="font-bold">{order.id}</p>
          </div>
          
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {(status === 'shipped' || status === 'delivered') && (
            <>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Courier</label>
                <select
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white focus:outline-none"
                >
                  <option value="">Select Courier</option>
                  <option value="delhivery">Delhivery</option>
                  <option value="bluedart">BlueDart</option>
                  <option value="dtdc">DTDC</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Tracking Number</label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Enter tracking number"
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex gap-4 pt-4">
            <button
              onClick={() => onUpdate(order.id, status, { tracking_number: trackingNumber, courier })}
              className="flex-1 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige transition-all"
            >
              Update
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

// Category Management Modal
const CategoryModal = ({ categories, editingCategory, onSave, onDelete, onEdit, onClose }) => {
  const [name, setName] = useState(editingCategory?.name || '');
  const [slug, setSlug] = useState(editingCategory?.slug || '');
  const [description, setDescription] = useState(editingCategory?.description || '');

  useEffect(() => {
    if (editingCategory) {
      setName(editingCategory.name);
      setSlug(editingCategory.slug);
      setDescription(editingCategory.description || '');
    } else {
      setName('');
      setSlug('');
      setDescription('');
    }
  }, [editingCategory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ name, slug: slug || name.toLowerCase().replace(/\s+/g, '-'), description });
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <h2 className="font-syne font-bold text-lg uppercase">
            {editingCategory ? 'Edit Category' : 'Manage Categories'}
          </h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4">
          {/* Existing categories */}
          {!editingCategory && (
            <div className="mb-6">
              <p className="text-xs text-ash-grey uppercase mb-3">Existing Categories</p>
              <div className="space-y-2">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center justify-between bg-ash-grey/10 px-3 py-2">
                    <span>{cat.name}</span>
                    <div className="flex gap-2">
                      <button onClick={() => onEdit(cat)} className="text-ash-grey hover:text-bone-white">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => onDelete(cat.id)} className="text-red-400 hover:text-red-300">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add/Edit form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-ash-grey uppercase">{editingCategory ? 'Edit' : 'Add New'} Category</p>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name"
              required
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none"
            />
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="Slug (auto-generated)"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none"
            />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              rows={2}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm text-bone-white placeholder:text-ash-grey focus:border-bone-white focus:outline-none"
            />
            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige transition-all"
              >
                {editingCategory ? 'Update' : 'Add'} Category
              </button>
              {editingCategory && (
                <button
                  type="button"
                  onClick={() => onEdit(null)}
                  className="px-6 py-3 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase hover:border-bone-white hover:text-bone-white transition-all"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
