/**
 * Category Management Component
 * Features: Full CRUD, Reorder, Edit, Delete with confirmation
 */
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Plus, Trash2, Edit2, GripVertical, ChevronUp, ChevronDown, 
  Check, X, Eye, EyeOff, Save, FolderOpen
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CategoryManagement = ({ token }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [showAddNew, setShowAddNew] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: '',
    slug: '',
    description: '',
    is_active: true,
    display_order: 0
  });

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API}/admin/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(res.data.sort((a, b) => (a.display_order || 0) - (b.display_order || 0)));
    } catch (err) {
      console.error('Failed to fetch categories:', err);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [token]);

  // Generate slug from name
  const generateSlug = (name) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  };

  // Create new category
  const handleCreate = async () => {
    if (!newCategory.name.trim()) {
      toast.error('Category name is required');
      return;
    }

    try {
      const slug = newCategory.slug || generateSlug(newCategory.name);
      const display_order = categories.length + 1;
      
      await axios.post(`${API}/admin/categories`, 
        { ...newCategory, slug, display_order },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Category created successfully');
      setShowAddNew(false);
      setNewCategory({ name: '', slug: '', description: '', is_active: true, display_order: 0 });
      fetchCategories();
    } catch (err) {
      toast.error('Failed to create category');
    }
  };

  // Update category
  const handleUpdate = async (id) => {
    try {
      const slug = editData.slug || generateSlug(editData.name);
      await axios.put(`${API}/admin/categories/${id}`, 
        { ...editData, slug },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Category updated');
      setEditingId(null);
      setEditData({});
      fetchCategories();
    } catch (err) {
      toast.error('Failed to update category');
    }
  };

  // Delete category
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"? Products in this category will need to be reassigned.`)) {
      return;
    }

    try {
      await axios.delete(`${API}/admin/categories/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Category deleted');
      fetchCategories();
    } catch (err) {
      toast.error('Failed to delete category');
    }
  };

  // Toggle category active status
  const handleToggleActive = async (cat) => {
    try {
      await axios.put(`${API}/admin/categories/${cat.id}`, 
        { is_active: !cat.is_active },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchCategories();
    } catch (err) {
      toast.error('Failed to update category');
    }
  };

  // Move category up/down
  const handleMove = async (index, direction) => {
    const newOrder = [...categories];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;
    
    [newOrder[index], newOrder[targetIndex]] = [newOrder[targetIndex], newOrder[index]];
    
    // Update display orders
    const orderUpdates = newOrder.map((cat, idx) => ({
      id: cat.id,
      display_order: idx + 1
    }));

    try {
      await axios.put(`${API}/admin/categories/reorder`, orderUpdates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(newOrder.map((cat, idx) => ({ ...cat, display_order: idx + 1 })));
      toast.success('Order updated');
    } catch (err) {
      toast.error('Failed to reorder');
    }
  };

  // Start editing a category
  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditData({ ...cat });
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin w-8 h-8 border-2 border-bone-white border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl uppercase flex items-center gap-2">
            <FolderOpen className="w-5 h-5" />
            Category Management
          </h2>
          <p className="text-sm text-ash-grey mt-1">
            Manage product categories, reorder display, and edit properties
          </p>
        </div>
        <button
          onClick={() => setShowAddNew(true)}
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {/* Add New Category Form */}
      {showAddNew && (
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 space-y-4">
          <h3 className="font-bold text-sm uppercase text-bone-white">New Category</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Name *</label>
              <input
                type="text"
                value={newCategory.name}
                onChange={(e) => setNewCategory({ 
                  ...newCategory, 
                  name: e.target.value,
                  slug: generateSlug(e.target.value)
                })}
                placeholder="Category name"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Slug</label>
              <input
                type="text"
                value={newCategory.slug}
                onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
                placeholder="auto-generated"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Description</label>
              <input
                type="text"
                value={newCategory.description}
                onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                placeholder="Brief description"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newCategory.is_active}
                onChange={(e) => setNewCategory({ ...newCategory, is_active: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm text-bone-white">Active</span>
            </label>
            <div className="flex-1" />
            <button
              onClick={() => setShowAddNew(false)}
              className="px-4 py-2 text-sm text-ash-grey hover:text-bone-white"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="flex items-center gap-2 bg-green-500/20 text-green-400 border border-green-500/30 px-4 py-2 text-sm font-bold uppercase hover:bg-green-500/30"
            >
              <Check className="w-4 h-4" /> Create
            </button>
          </div>
        </div>
      )}

      {/* Categories List */}
      <div className="border border-ash-grey/20">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 p-3 bg-ash-grey/10 text-xs text-ash-grey uppercase font-bold">
          <div className="col-span-1 text-center">Order</div>
          <div className="col-span-3">Name</div>
          <div className="col-span-2">Slug</div>
          <div className="col-span-3">Description</div>
          <div className="col-span-1 text-center">Status</div>
          <div className="col-span-2 text-center">Actions</div>
        </div>

        {/* Category Rows */}
        {categories.length === 0 ? (
          <div className="p-8 text-center text-ash-grey">
            No categories found. Create your first category.
          </div>
        ) : (
          categories.map((cat, index) => (
            <div 
              key={cat.id} 
              className={`grid grid-cols-12 gap-4 p-3 border-t border-ash-grey/10 items-center ${
                editingId === cat.id ? 'bg-ash-grey/5' : 'hover:bg-ash-grey/5'
              }`}
            >
              {/* Order Controls */}
              <div className="col-span-1 flex items-center justify-center gap-1">
                <div className="flex flex-col">
                  <button
                    onClick={() => handleMove(index, 'up')}
                    disabled={index === 0}
                    className={`p-0.5 ${index === 0 ? 'text-ash-grey/30' : 'text-ash-grey hover:text-bone-white'}`}
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleMove(index, 'down')}
                    disabled={index === categories.length - 1}
                    className={`p-0.5 ${index === categories.length - 1 ? 'text-ash-grey/30' : 'text-ash-grey hover:text-bone-white'}`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-xs text-ash-grey ml-1">{cat.display_order || index + 1}</span>
              </div>

              {/* Name */}
              <div className="col-span-3">
                {editingId === cat.id ? (
                  <input
                    type="text"
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/30 px-2 py-1 text-sm text-bone-white"
                  />
                ) : (
                  <span className="text-sm font-medium text-bone-white">{cat.name}</span>
                )}
              </div>

              {/* Slug */}
              <div className="col-span-2">
                {editingId === cat.id ? (
                  <input
                    type="text"
                    value={editData.slug}
                    onChange={(e) => setEditData({ ...editData, slug: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/30 px-2 py-1 text-sm text-bone-white"
                  />
                ) : (
                  <span className="text-xs text-ash-grey font-mono">{cat.slug}</span>
                )}
              </div>

              {/* Description */}
              <div className="col-span-3">
                {editingId === cat.id ? (
                  <input
                    type="text"
                    value={editData.description || ''}
                    onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/30 px-2 py-1 text-sm text-bone-white"
                  />
                ) : (
                  <span className="text-xs text-ash-grey">{cat.description || '-'}</span>
                )}
              </div>

              {/* Status */}
              <div className="col-span-1 flex justify-center">
                <button
                  onClick={() => handleToggleActive(cat)}
                  className={`p-1 rounded ${
                    cat.is_active 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-red-500/20 text-red-400'
                  }`}
                  title={cat.is_active ? 'Active - Click to deactivate' : 'Inactive - Click to activate'}
                >
                  {cat.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>

              {/* Actions */}
              <div className="col-span-2 flex items-center justify-center gap-2">
                {editingId === cat.id ? (
                  <>
                    <button
                      onClick={() => handleUpdate(cat.id)}
                      className="p-1.5 bg-green-500/20 text-green-400 hover:bg-green-500/30"
                      title="Save"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-1.5 bg-ash-grey/20 text-ash-grey hover:bg-ash-grey/30"
                      title="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => startEdit(cat)}
                      className="p-1.5 bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(cat.id, cat.name)}
                      className="p-1.5 bg-red-500/20 text-red-400 hover:bg-red-500/30"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Info */}
      <div className="text-xs text-ash-grey bg-ash-grey/5 p-3 border border-ash-grey/10">
        <strong>Tips:</strong> 
        <ul className="list-disc ml-4 mt-1 space-y-1">
          <li>Use arrow buttons to change display order on homepage and shop pages</li>
          <li>Deactivated categories won't show on the frontend but products remain linked</li>
          <li>Products can belong to multiple categories for better organization</li>
        </ul>
      </div>
    </div>
  );
};

export default CategoryManagement;
