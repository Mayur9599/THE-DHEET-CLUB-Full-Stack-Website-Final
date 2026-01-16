import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Save, X, Plus, Trash2, Upload, LogOut, Lock, Edit2, Package, Image as ImageIcon } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPanel = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  const [newProduct, setNewProduct] = useState({
    name: '',
    collection: 'Oversized T-Shirts',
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
      fetchProducts();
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
      fetchProducts();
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
    toast.success('Logged out');
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/products`);
      setProducts(response.data);
    } catch (error) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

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
        // Add to existing product
        const product = products.find(p => p.id === productId);
        if (product) {
          const updatedImages = [...(product.images || []), response.data.url];
          await handleUpdateProduct(productId, { images: updatedImages });
        }
      } else {
        // Add to new product form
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

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center px-4 py-32">
        <div className="w-full max-w-md">
          <div className="text-center mb-12">
            <Lock className="w-16 h-16 mx-auto mb-6 text-dheet-black" />
            <h1 className="font-syne font-bold text-3xl uppercase tracking-tight mb-2 text-dheet-black">
              Admin Panel
            </h1>
            <p className="text-sm text-ash-grey uppercase tracking-widest">Product Management</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6" data-testid="admin-login-form">
            <div>
              <input
                type="password"
                placeholder="ADMIN PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                data-testid="admin-password-input"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-dheet-black text-bone-white px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50"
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
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <p className="text-ash-grey">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="admin-panel">
      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between mb-12">
          <div>
            <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-4 text-dheet-black">
              Admin Panel
            </h1>
            <p className="text-ash-grey">Manage products, stock, and inventory</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-2 bg-dheet-black text-bone-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
              data-testid="add-product-button"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 border border-ash-grey text-ash-grey px-6 py-3 text-xs font-bold uppercase tracking-widest hover:border-dheet-black hover:text-dheet-black transition-all"
              data-testid="admin-logout-button"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Add Product Form Modal */}
        {showAddForm && (
          <div className="fixed inset-0 bg-dheet-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-bone-white w-full max-w-4xl max-h-[90vh] overflow-y-auto p-8" data-testid="add-product-modal">
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-syne font-bold text-2xl uppercase tracking-tight text-dheet-black">Add New Product</h2>
                <button onClick={() => setShowAddForm(false)} className="text-ash-grey hover:text-dheet-black">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreateProduct} className="space-y-8">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Product Name *</label>
                    <input
                      type="text"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                      required
                      className="w-full bg-transparent border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                      placeholder="e.g., SILENT POWER TEE"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Price (₹) *</label>
                    <input
                      type="number"
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({ ...newProduct, price: parseInt(e.target.value) || 0 })}
                      required
                      className="w-full bg-transparent border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                      placeholder="1499"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Collection</label>
                    <select
                      value={newProduct.collection}
                      onChange={(e) => setNewProduct({ ...newProduct, collection: e.target.value })}
                      className="w-full bg-bone-white border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                    >
                      <option value="Oversized T-Shirts">Oversized T-Shirts</option>
                      <option value="Regular Fit T-Shirts">Regular Fit T-Shirts</option>
                      <option value="Typography T-Shirts">Typography T-Shirts</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Fit Type</label>
                    <select
                      value={newProduct.fit_type}
                      onChange={(e) => setNewProduct({ ...newProduct, fit_type: e.target.value })}
                      className="w-full bg-bone-white border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                    >
                      <option value="Oversized">Oversized</option>
                      <option value="Regular Fit">Regular Fit</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Description</label>
                  <textarea
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                    rows={3}
                    className="w-full bg-transparent border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                    placeholder="Product description..."
                  />
                </div>

                {/* Additional Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Fabric</label>
                    <input
                      type="text"
                      value={newProduct.fabric}
                      onChange={(e) => setNewProduct({ ...newProduct, fabric: e.target.value })}
                      className="w-full bg-transparent border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                      placeholder="240 GSM Premium Cotton"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Fit Details</label>
                    <input
                      type="text"
                      value={newProduct.fit}
                      onChange={(e) => setNewProduct({ ...newProduct, fit: e.target.value })}
                      className="w-full bg-transparent border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                      placeholder="Oversized, drop shoulders"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 text-ash-grey">Care Instructions</label>
                  <input
                    type="text"
                    value={newProduct.care}
                    onChange={(e) => setNewProduct({ ...newProduct, care: e.target.value })}
                    className="w-full bg-transparent border border-ash-grey/30 px-4 py-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                    placeholder="Machine wash cold, tumble dry low"
                  />
                </div>

                {/* Stock Management */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Stock by Size</label>
                  <div className="grid grid-cols-5 gap-4">
                    {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                      <div key={size}>
                        <label className="block text-center text-sm font-bold mb-2 text-dheet-black">{size}</label>
                        <input
                          type="number"
                          value={newProduct.stock[size] || 0}
                          onChange={(e) => setNewProduct({
                            ...newProduct,
                            stock: { ...newProduct.stock, [size]: parseInt(e.target.value) || 0 }
                          })}
                          className="w-full bg-transparent border border-ash-grey/30 px-3 py-2 text-sm text-center text-dheet-black focus:border-dheet-black focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Images */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Product Images</label>
                  <div className="flex flex-wrap gap-4 mb-4">
                    {newProduct.images.map((img, idx) => (
                      <div key={idx} className="relative w-24 h-32 bg-sand-beige/20">
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeNewProductImage(idx)}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-dheet-black text-bone-white rounded-full flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <label className="w-24 h-32 border-2 border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-dheet-black transition-colors">
                      <Upload className="w-6 h-6 text-ash-grey mb-2" />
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
                      className="w-4 h-4 accent-dheet-black"
                    />
                    <span className="text-sm text-dheet-black">Featured</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProduct.bestseller}
                      onChange={(e) => setNewProduct({ ...newProduct, bestseller: e.target.checked })}
                      className="w-4 h-4 accent-dheet-black"
                    />
                    <span className="text-sm text-dheet-black">Bestseller</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProduct.limited}
                      onChange={(e) => setNewProduct({ ...newProduct, limited: e.target.checked })}
                      className="w-4 h-4 accent-dheet-black"
                    />
                    <span className="text-sm text-dheet-black">Limited Drop</span>
                  </label>
                </div>

                {/* Actions */}
                <div className="flex gap-4 pt-6 border-t border-ash-grey/20">
                  <button
                    type="submit"
                    className="flex-1 bg-dheet-black text-bone-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
                  >
                    Create Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-8 py-4 border border-ash-grey text-ash-grey text-sm font-bold uppercase tracking-widest hover:border-dheet-black hover:text-dheet-black transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Products List */}
        <div className="space-y-8">
          {products.length === 0 ? (
            <div className="text-center py-24 border border-ash-grey/20 bg-sand-beige/10">
              <Package className="w-16 h-16 mx-auto mb-4 text-ash-grey" />
              <p className="text-xl text-ash-grey mb-4">No products yet</p>
              <button
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center gap-2 bg-dheet-black text-bone-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
              >
                <Plus className="w-4 h-4" />
                Add First Product
              </button>
            </div>
          ) : (
            products.map((product) => (
              <div key={product.id} className="border border-ash-grey/20 p-6 bg-sand-beige/10" data-testid={`product-${product.id}`}>
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  {/* Product Images */}
                  <div>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {product.images && product.images.map((img, idx) => (
                        <div key={idx} className="relative w-20 h-24 bg-sand-beige/20 group">
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          <button
                            onClick={() => removeImage(product.id, idx)}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-dheet-black text-bone-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <label className="w-20 h-24 border-2 border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-dheet-black transition-colors">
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
                    <p className="text-xs text-ash-grey">ID: {product.id}</p>
                  </div>

                  {/* Product Info */}
                  <div>
                    <h3 className="font-syne font-bold text-xl uppercase mb-2 text-dheet-black">{product.name}</h3>
                    <select
                      value={product.collection || ''}
                      onChange={(e) => handleUpdateProduct(product.id, { collection: e.target.value })}
                      className="w-full bg-bone-white border border-ash-grey/30 px-3 py-2 text-sm text-dheet-black focus:border-dheet-black focus:outline-none mb-3"
                    >
                      <option value="Oversized T-Shirts">Oversized T-Shirts</option>
                      <option value="Regular Fit T-Shirts">Regular Fit T-Shirts</option>
                      <option value="Typography T-Shirts">Typography T-Shirts</option>
                    </select>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-sm text-dheet-black">₹</span>
                      <input
                        type="number"
                        defaultValue={product.price}
                        onBlur={(e) => handleUpdateProduct(product.id, { price: parseInt(e.target.value) })}
                        className="flex-1 bg-transparent border-b border-ash-grey/30 px-2 py-1 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="flex items-center gap-1 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={product.featured || false}
                          onChange={(e) => handleUpdateProduct(product.id, { featured: e.target.checked })}
                          className="w-3 h-3 accent-dheet-black"
                        />
                        Featured
                      </label>
                      <label className="flex items-center gap-1 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={product.bestseller || false}
                          onChange={(e) => handleUpdateProduct(product.id, { bestseller: e.target.checked })}
                          className="w-3 h-3 accent-dheet-black"
                        />
                        Bestseller
                      </label>
                      <label className="flex items-center gap-1 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={product.limited || false}
                          onChange={(e) => handleUpdateProduct(product.id, { limited: e.target.checked })}
                          className="w-3 h-3 accent-dheet-black"
                        />
                        Limited
                      </label>
                    </div>
                  </div>

                  {/* Stock Management */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-ash-grey">Stock by Size</h4>
                    <div className="space-y-2">
                      {product.sizes && product.sizes.map((size) => (
                        <div key={size} className="flex items-center gap-3">
                          <span className="text-sm w-10 text-dheet-black font-bold">{size}</span>
                          <input
                            type="number"
                            defaultValue={product.stock?.[size] || 0}
                            onBlur={(e) => handleUpdateProduct(product.id, { 
                              stock: { ...product.stock, [size]: parseInt(e.target.value) || 0 }
                            })}
                            className="flex-1 bg-transparent border-b border-ash-grey/30 px-2 py-1 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                          />
                          <span className="text-xs text-ash-grey">pcs</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={() => handleDeleteProduct(product.id)}
                      className="flex items-center justify-center gap-2 border border-red-500 text-red-500 px-4 py-3 text-xs font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Stats */}
        <div className="mt-12 pt-8 border-t border-ash-grey/20">
          <div className="flex items-center gap-8 text-sm text-ash-grey">
            <span>Total Products: <strong className="text-dheet-black">{products.length}</strong></span>
            <span>Featured: <strong className="text-dheet-black">{products.filter(p => p.featured).length}</strong></span>
            <span>Bestsellers: <strong className="text-dheet-black">{products.filter(p => p.bestseller).length}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
