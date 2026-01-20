/**
 * Enhanced Product Modal Component
 * Supports: Multi-category assignment, Color variants with stock per size/color
 */
import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Upload, ChevronDown, ChevronUp, Palette } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Reusable Input component
const Input = ({ label, value, onChange, type = 'text', placeholder, required, className = '', ...props }) => (
  <div className={className}>
    {label && <label className="block text-xs text-ash-grey uppercase mb-2">{label}</label>}
    <input
      type={type}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white placeholder-ash-grey/50 focus:border-bone-white/50 outline-none"
      {...props}
    />
  </div>
);

// Reusable Textarea component
const Textarea = ({ label, value, onChange, placeholder, rows = 3 }) => (
  <div>
    {label && <label className="block text-xs text-ash-grey uppercase mb-2">{label}</label>}
    <textarea
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white placeholder-ash-grey/50 focus:border-bone-white/50 outline-none resize-none"
    />
  </div>
);

// Reusable Checkbox component
const Checkbox = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 rounded border-ash-grey/30 bg-ash-grey/10 text-bone-white focus:ring-0"
    />
    <span className="text-sm text-bone-white">{label}</span>
  </label>
);

// Multi-select dropdown for categories
const MultiSelectCategories = ({ categories, selected, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const toggleCategory = (catName) => {
    if (selected.includes(catName)) {
      onChange(selected.filter(c => c !== catName));
    } else {
      onChange([...selected, catName]);
    }
  };

  return (
    <div className="relative">
      <label className="block text-xs text-ash-grey uppercase mb-2">Categories (Multi-Select)</label>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white cursor-pointer flex items-center justify-between min-h-[38px]"
      >
        <div className="flex flex-wrap gap-1">
          {selected.length > 0 ? (
            selected.map(cat => (
              <span key={cat} className="bg-bone-white/20 px-2 py-0.5 text-xs rounded">
                {cat}
              </span>
            ))
          ) : (
            <span className="text-ash-grey/50">Select categories...</span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-dheet-black border border-ash-grey/20 max-h-60 overflow-y-auto">
          {categories.filter(c => c.is_active).map(cat => (
            <div
              key={cat.id || cat.name}
              onClick={() => toggleCategory(cat.name)}
              className={`px-3 py-2 text-sm cursor-pointer flex items-center gap-2 hover:bg-ash-grey/10 ${
                selected.includes(cat.name) ? 'bg-bone-white/10 text-bone-white' : 'text-ash-grey'
              }`}
            >
              <input
                type="checkbox"
                checked={selected.includes(cat.name)}
                onChange={() => {}}
                className="w-4 h-4"
              />
              <span>{cat.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Color Variant Manager Component
const ColorVariantManager = ({ variants, sizes, onChange }) => {
  const [expanded, setExpanded] = useState(null);
  
  // Default colors for quick selection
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
    onChange([...variants, newVariant]);
    setExpanded(newVariant.id);
  };

  const updateVariant = (id, updates) => {
    onChange(variants.map(v => v.id === id ? { ...v, ...updates } : v));
  };

  const removeVariant = (id) => {
    onChange(variants.filter(v => v.id !== id));
    if (expanded === id) setExpanded(null);
  };

  const selectPresetColor = (variantId, preset) => {
    updateVariant(variantId, { name: preset.name, hex: preset.hex });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-xs text-ash-grey uppercase">Color Variants & Stock</label>
        <button
          type="button"
          onClick={addVariant}
          className="flex items-center gap-1 text-xs bg-bone-white/10 hover:bg-bone-white/20 px-3 py-1.5 text-bone-white"
        >
          <Plus className="w-3 h-3" /> Add Color
        </button>
      </div>

      {variants.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-ash-grey/30 text-ash-grey text-sm">
          <Palette className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No color variants added</p>
          <p className="text-xs mt-1">Add colors to manage stock per size/color combination</p>
        </div>
      ) : (
        <div className="space-y-2">
          {variants.map((variant, idx) => (
            <div key={variant.id} className="border border-ash-grey/20 bg-ash-grey/5">
              {/* Color Header */}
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
                    <span className="text-sm font-medium text-bone-white">
                      {variant.name || `Color ${idx + 1}`}
                    </span>
                    <span className="text-xs text-ash-grey ml-2">
                      ({Object.values(variant.stock || {}).reduce((a, b) => a + b, 0)} units)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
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
                  {/* Color Selection */}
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
                          onClick={() => selectPresetColor(variant.id, color)}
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
        </div>
      )}
    </div>
  );
};

// Main Enhanced Product Modal
const EnhancedProductModal = ({ 
  product, 
  setProduct, 
  categories, 
  sizes, 
  onSubmit, 
  onClose, 
  onImageUpload, 
  uploadingImage,
  isEdit = false 
}) => {
  const activeSizes = sizes.filter(s => s.is_active).map(s => s.name);
  
  // Initialize categories array from product
  useEffect(() => {
    if (product && !product.categories) {
      // Migrate from single category to categories array
      const cats = product.category ? [product.category] : [];
      setProduct(prev => ({ ...prev, categories: cats }));
    }
  }, []);

  // Initialize color_variants if not present
  useEffect(() => {
    if (product && !product.color_variants) {
      setProduct(prev => ({ ...prev, color_variants: [] }));
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Set primary category from categories array for backward compatibility
    const updatedProduct = {
      ...product,
      category: product.categories?.[0] || product.category || '',
      collection: product.categories?.[0] || product.collection || ''
    };
    onSubmit(e, updatedProduct);
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-4xl my-8">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <h2 className="font-syne font-bold text-xl uppercase">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input 
              label="Product Name *" 
              value={product.name} 
              onChange={(v) => setProduct({ ...product, name: v })} 
              required 
            />
            <Input 
              label="SKU" 
              value={product.sku} 
              onChange={(v) => setProduct({ ...product, sku: v })} 
              placeholder="Auto-generated if empty" 
            />
          </div>

          {/* Pricing & Status */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input 
              label="Price (₹) *" 
              type="number" 
              value={product.price} 
              onChange={(v) => setProduct({ ...product, price: parseInt(v) || 0 })} 
              required 
            />
            <Input 
              label="MRP (₹)" 
              type="number" 
              value={product.mrp} 
              onChange={(v) => setProduct({ ...product, mrp: parseInt(v) || null })} 
            />
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Status</label>
              <select
                value={product.status}
                onChange={(e) => setProduct({ ...product, status: e.target.value })}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              >
                <option value="active">Live</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
            <Input 
              label="Fit Type" 
              value={product.fit_type} 
              onChange={(v) => setProduct({ ...product, fit_type: v })} 
              placeholder="Oversized" 
            />
          </div>

          {/* Multi-Category Selection */}
          <MultiSelectCategories
            categories={categories}
            selected={product.categories || (product.category ? [product.category] : [])}
            onChange={(cats) => setProduct({ ...product, categories: cats, category: cats[0] || '' })}
          />

          {/* Description */}
          <Textarea 
            label="Description" 
            value={product.description} 
            onChange={(v) => setProduct({ ...product, description: v })} 
          />

          {/* Product Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input 
              label="Fabric" 
              value={product.fabric} 
              onChange={(v) => setProduct({ ...product, fabric: v })} 
              placeholder="240 GSM Premium Cotton" 
            />
            <Input 
              label="GSM" 
              type="number" 
              value={product.gsm} 
              onChange={(v) => setProduct({ ...product, gsm: parseInt(v) || null })} 
            />
            <Input 
              label="Care Instructions" 
              value={product.care} 
              onChange={(v) => setProduct({ ...product, care: v })} 
              placeholder="Machine wash cold" 
            />
          </div>

          {/* Color Variants with Stock */}
          <ColorVariantManager
            variants={product.color_variants || []}
            sizes={activeSizes}
            onChange={(variants) => setProduct({ ...product, color_variants: variants })}
          />

          {/* Legacy Stock (shown only if no color variants) */}
          {(!product.color_variants || product.color_variants.length === 0) && (
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-4">
                Stock by Size <span className="text-ash-grey/50">(No color variants)</span>
              </label>
              <div className="grid grid-cols-5 md:grid-cols-7 gap-4">
                {activeSizes.map((size) => (
                  <div key={size}>
                    <label className="block text-center text-sm font-bold mb-2">{size}</label>
                    <input 
                      type="number" 
                      value={product.stock?.[size] || 0} 
                      onChange={(e) => setProduct({ 
                        ...product, 
                        stock: { ...product.stock, [size]: parseInt(e.target.value) || 0 } 
                      })} 
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center text-bone-white" 
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Product Images */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-4">Product Images</label>
            <div className="flex flex-wrap gap-4">
              {(product.images || []).map((img, idx) => (
                <div key={idx} className="relative w-20 h-24 bg-ash-grey/20">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button 
                    type="button" 
                    onClick={() => setProduct({ 
                      ...product, 
                      images: product.images.filter((_, i) => i !== idx) 
                    })} 
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <label className="w-20 h-24 border border-dashed border-ash-grey/30 flex flex-col items-center justify-center cursor-pointer hover:border-bone-white">
                <Upload className="w-5 h-5 text-ash-grey mb-1" />
                <span className="text-xs text-ash-grey">Upload</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={onImageUpload} 
                  className="hidden" 
                  disabled={uploadingImage} 
                />
              </label>
            </div>
          </div>

          {/* SEO Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input 
              label="Meta Title (SEO)" 
              value={product.meta_title} 
              onChange={(v) => setProduct({ ...product, meta_title: v })} 
            />
            <Input 
              label="URL Slug" 
              value={product.slug} 
              onChange={(v) => setProduct({ ...product, slug: v })} 
              placeholder="auto-generated" 
            />
          </div>
          <Textarea 
            label="Meta Description (SEO)" 
            value={product.meta_description} 
            onChange={(v) => setProduct({ ...product, meta_description: v })} 
            rows={2} 
          />

          {/* Product Flags */}
          <div className="flex flex-wrap gap-6">
            <Checkbox 
              label="Featured" 
              checked={product.featured} 
              onChange={(v) => setProduct({ ...product, featured: v })} 
            />
            <Checkbox 
              label="Bestseller" 
              checked={product.bestseller} 
              onChange={(v) => setProduct({ ...product, bestseller: v })} 
            />
            <Checkbox 
              label="Limited Drop" 
              checked={product.limited} 
              onChange={(v) => setProduct({ ...product, limited: v })} 
            />
            <Checkbox 
              label="New Arrival" 
              checked={product.new_arrival} 
              onChange={(v) => setProduct({ ...product, new_arrival: v })} 
            />
            <Checkbox 
              label="Free Shipping" 
              checked={product.free_shipping} 
              onChange={(v) => setProduct({ ...product, free_shipping: v })} 
            />
          </div>

          {/* Form Actions */}
          <div className="flex gap-4 pt-4 border-t border-ash-grey/20">
            <button 
              type="submit" 
              className="flex-1 bg-bone-white text-dheet-black px-8 py-4 text-sm font-bold uppercase hover:bg-sand-beige"
            >
              {isEdit ? 'Update Product' : 'Create Product'}
            </button>
            <button 
              type="button" 
              onClick={onClose} 
              className="px-8 py-4 border border-ash-grey/30 text-ash-grey text-sm font-bold uppercase hover:border-bone-white hover:text-bone-white"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EnhancedProductModal;
export { MultiSelectCategories, ColorVariantManager };
