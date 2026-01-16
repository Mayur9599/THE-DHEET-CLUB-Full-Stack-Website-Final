import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Save, X } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPanel = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setProducts(response.data);
    } catch (error) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStock = async (productId, size, newStock) => {
    try {
      const product = products.find(p => p.id === productId);
      const updatedStock = { ...product.stock, [size]: parseInt(newStock) };
      
      await axios.put(`${API}/admin/products/${productId}`, {
        ...product,
        stock: updatedStock
      });
      
      toast.success('Stock updated');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to update stock');
    }
  };

  const handleUpdatePrice = async (productId, newPrice) => {
    try {
      const product = products.find(p => p.id === productId);
      
      await axios.put(`${API}/admin/products/${productId}`, {
        ...product,
        price: parseInt(newPrice)
      });
      
      toast.success('Price updated');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to update price');
    }
  };

  const handleUpdateCollection = async (productId, newCollection) => {
    try {
      const product = products.find(p => p.id === productId);
      
      await axios.put(`${API}/admin/products/${productId}`, {
        ...product,
        collection: newCollection
      });
      
      toast.success('Collection updated');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to update collection');
    }
  };

  const handleUpdateImages = async (productId, images) => {
    try {
      const product = products.find(p => p.id === productId);
      
      await axios.put(`${API}/admin/products/${productId}`, {
        ...product,
        images: images.split(',').map(img => img.trim())
      });
      
      toast.success('Images updated');
      fetchProducts();
      setEditingProduct(null);
    } catch (error) {
      toast.error('Failed to update images');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <p className="text-ash-grey">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24">
      <div className="max-w-[1600px] mx-auto">
        <div className="mb-12">
          <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-4 text-dheet-black">
            Product Management
          </h1>
          <p className="text-ash-grey">Update stock, prices, and product images</p>
        </div>

        <div className="space-y-8">
          {products.map((product) => (
            <div key={product.id} className="border border-ash-grey/20 p-6 bg-sand-beige/10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Product Info */}
                <div>
                  <img 
                    src={product.images[0]} 
                    alt={product.name}
                    className="w-full aspect-[3/4] object-cover mb-4"
                  />
                  <h3 className="font-syne font-bold text-xl uppercase mb-2 text-dheet-black">{product.name}</h3>
                  <p className="text-sm text-ash-grey mb-2">{product.collection}</p>
                  <p className="text-sm text-ash-grey">ID: {product.id}</p>
                </div>

                {/* Stock Management */}
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Stock by Size</h4>
                  <div className="space-y-3">
                    {product.sizes && product.sizes.map((size) => (
                      <div key={size} className="flex items-center gap-4">
                        <span className="text-sm w-12 text-dheet-black">{size}</span>
                        <input
                          type="number"
                          defaultValue={product.stock?.[size] || 0}
                          onBlur={(e) => handleUpdateStock(product.id, size, e.target.value)}
                          className="flex-1 bg-transparent border-b border-ash-grey/30 px-2 py-2 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                        />
                        <span className="text-xs text-ash-grey">pieces</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Price & Images */}
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Collection Assignment</h4>
                  <div className="space-y-3 mb-6">
                    <select
                      defaultValue={product.collection}
                      onChange={(e) => handleUpdateCollection(product.id, e.target.value)}
                      className="w-full bg-bone-white border border-ash-grey/30 px-3 py-2 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                    >
                      <option value="Oversized T-Shirts">Oversized T-Shirts</option>
                      <option value="Regular Fit T-Shirts">Regular Fit T-Shirts</option>
                      <option value="Typography T-Shirts">Typography T-Shirts</option>
                    </select>
                    <div className="text-xs text-ash-grey">
                      Product automatically appears in "All T-Shirts"
                    </div>
                  </div>

                  <h4 className="text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Price</h4>
                  <div className="flex items-center gap-2 mb-6">
                    <span className="text-sm text-dheet-black">₹</span>
                    <input
                      type="number"
                      defaultValue={product.price}
                      onBlur={(e) => handleUpdatePrice(product.id, e.target.value)}
                      className="flex-1 bg-transparent border-b border-ash-grey/30 px-2 py-2 text-sm text-dheet-black focus:border-dheet-black focus:outline-none"
                    />
                  </div>

                  <h4 className="text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Product Images</h4>
                  {editingProduct === product.id ? (
                    <div>
                      <textarea
                        defaultValue={product.images.join(', ')}
                        rows={4}
                        className="w-full bg-transparent border border-ash-grey/30 p-3 text-sm text-dheet-black focus:border-dheet-black focus:outline-none mb-3"
                        placeholder="Image URL 1, Image URL 2"
                        id={`images-${product.id}`}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            const textarea = document.getElementById(`images-${product.id}`);
                            handleUpdateImages(product.id, textarea.value);
                          }}
                          className="flex-1 bg-dheet-black text-bone-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
                        >
                          <Save className="w-4 h-4 inline mr-2" />
                          Save
                        </button>
                        <button
                          onClick={() => setEditingProduct(null)}
                          className="px-4 py-2 border border-ash-grey/30 text-ash-grey text-xs font-bold uppercase tracking-widest hover:border-dheet-black hover:text-dheet-black transition-all"
                        >
                          <X className="w-4 h-4 inline" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex gap-2 mb-3">
                        {product.images.map((img, idx) => (
                          <img key={idx} src={img} alt="" className="w-16 h-20 object-cover" />
                        ))}
                      </div>
                      <button
                        onClick={() => setEditingProduct(product.id)}
                        className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors"
                      >
                        Edit Images
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
