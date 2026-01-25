import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Plus, Trash2, Save, X, RefreshCw, DollarSign, TrendingUp, TrendingDown,
  Calendar, Grid, LayoutGrid, Columns, Type, ChevronUp, ChevronDown, CreditCard, Search, Info
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= Copyright Settings =============
export const CopyrightSettings = () => {
  const [settings, setSettings] = useState({
    enabled: true,
    year_mode: 'auto',
    manual_year: new Date().getFullYear(),
    brand_name: 'THE DHEET CLUB',
    custom_text: '',
    show_all_rights: true
  });
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    generatePreview();
  }, [settings]);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/copyright-settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch copyright settings:', error);
    }
  };

  const generatePreview = () => {
    if (!settings.enabled) {
      setPreview('(Hidden)');
      return;
    }
    const year = settings.year_mode === 'manual' ? settings.manual_year : new Date().getFullYear();
    if (settings.custom_text) {
      setPreview(settings.custom_text.replace('{year}', year).replace('{brand}', settings.brand_name));
    } else {
      let text = `© ${year} ${settings.brand_name}`;
      if (settings.show_all_rights) text += '. All rights reserved.';
      setPreview(text);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/copyright-settings`, settings);
      toast.success('Copyright settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-ash-grey/10 border border-ash-grey/20 p-6" data-testid="copyright-settings">
      <h3 className="font-syne font-bold text-lg uppercase mb-6">Copyright Settings</h3>
      
      {/* Enable/Disable */}
      <label className="flex items-center gap-3 mb-6 cursor-pointer">
        <input 
          type="checkbox" 
          checked={settings.enabled}
          onChange={(e) => setSettings({...settings, enabled: e.target.checked})}
          className="w-5 h-5 accent-bone-white"
        />
        <span>Display Copyright in Footer</span>
      </label>

      {settings.enabled && (
        <div className="space-y-4">
          {/* Year Mode */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Year Mode</label>
            <div className="flex gap-4">
              <label className={`flex-1 p-3 border cursor-pointer text-center ${settings.year_mode === 'auto' ? 'border-bone-white bg-bone-white/10' : 'border-ash-grey/20'}`}>
                <input type="radio" name="year_mode" value="auto" checked={settings.year_mode === 'auto'} onChange={() => setSettings({...settings, year_mode: 'auto'})} className="sr-only" />
                <span className="text-sm">Auto (Current Year)</span>
              </label>
              <label className={`flex-1 p-3 border cursor-pointer text-center ${settings.year_mode === 'manual' ? 'border-bone-white bg-bone-white/10' : 'border-ash-grey/20'}`}>
                <input type="radio" name="year_mode" value="manual" checked={settings.year_mode === 'manual'} onChange={() => setSettings({...settings, year_mode: 'manual'})} className="sr-only" />
                <span className="text-sm">Manual Year</span>
              </label>
            </div>
          </div>

          {/* Manual Year Input */}
          {settings.year_mode === 'manual' && (
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Year</label>
              <input 
                type="number" 
                value={settings.manual_year}
                onChange={(e) => setSettings({...settings, manual_year: parseInt(e.target.value)})}
                className="w-32 bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
              />
            </div>
          )}

          {/* Brand Name */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Brand/Company Name</label>
            <input 
              type="text" 
              value={settings.brand_name}
              onChange={(e) => setSettings({...settings, brand_name: e.target.value})}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
            />
          </div>

          {/* All Rights Reserved */}
          <label className="flex items-center gap-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={settings.show_all_rights}
              onChange={(e) => setSettings({...settings, show_all_rights: e.target.checked})}
              className="w-4 h-4 accent-bone-white"
            />
            <span className="text-sm">Include "All rights reserved."</span>
          </label>

          {/* Custom Text */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Custom Format (Optional)</label>
            <input 
              type="text" 
              value={settings.custom_text}
              onChange={(e) => setSettings({...settings, custom_text: e.target.value})}
              placeholder="Use {year} and {brand} as placeholders"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
            />
            <p className="text-xs text-ash-grey mt-1">Leave empty for default format</p>
          </div>

          {/* Preview */}
          <div className="bg-dheet-black/50 border border-ash-grey/20 p-4 mt-4">
            <p className="text-xs text-ash-grey uppercase mb-2">Preview</p>
            <p className="text-sm text-bone-white">{preview}</p>
          </div>
        </div>
      )}

      <button 
        onClick={handleSave}
        disabled={loading}
        className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
      >
        <Save className="w-4 h-4" />
        {loading ? 'Saving...' : 'Save Copyright Settings'}
      </button>
    </div>
  );
};

// ============= Announcement Bar Settings =============
export const AnnouncementSettings = () => {
  const [settings, setSettings] = useState({
    enabled: false,
    messages: [],
    background_color: '#0E0E0E',
    text_color: '#EDE9E2',
    auto_scroll: true,
    scroll_speed: 5
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/announcement-settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch announcement settings:', error);
    }
  };

  const addMessage = () => {
    setSettings({
      ...settings,
      messages: [...settings.messages, { id: `ann_${Date.now()}`, text: '', link: '', is_active: true }]
    });
  };

  const updateMessage = (idx, field, value) => {
    const updated = [...settings.messages];
    updated[idx] = { ...updated[idx], [field]: value };
    setSettings({ ...settings, messages: updated });
  };

  const removeMessage = (idx) => {
    setSettings({ ...settings, messages: settings.messages.filter((_, i) => i !== idx) });
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/announcement-settings`, settings);
      toast.success('Announcement settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-ash-grey/10 border border-ash-grey/20 p-6" data-testid="announcement-settings">
      <h3 className="font-syne font-bold text-lg uppercase mb-6">Announcement Bar</h3>
      
      {/* Enable/Disable */}
      <label className="flex items-center gap-3 mb-6 cursor-pointer">
        <input 
          type="checkbox" 
          checked={settings.enabled}
          onChange={(e) => setSettings({...settings, enabled: e.target.checked})}
          className="w-5 h-5 accent-bone-white"
        />
        <span>Enable Announcement Bar</span>
      </label>

      {settings.enabled && (
        <div className="space-y-6">
          {/* Messages */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs text-ash-grey uppercase">Messages</label>
              <button onClick={addMessage} className="text-xs text-bone-white flex items-center gap-1 hover:text-ash-grey">
                <Plus className="w-4 h-4" /> Add Message
              </button>
            </div>
            <div className="space-y-3">
              {settings.messages.map((msg, idx) => (
                <div key={msg.id} className="flex gap-3 items-start bg-ash-grey/5 p-3 border border-ash-grey/10">
                  <input 
                    type="checkbox" 
                    checked={msg.is_active}
                    onChange={(e) => updateMessage(idx, 'is_active', e.target.checked)}
                    className="w-4 h-4 accent-bone-white mt-2"
                  />
                  <div className="flex-1 space-y-2">
                    <input 
                      type="text" 
                      value={msg.text}
                      onChange={(e) => updateMessage(idx, 'text', e.target.value)}
                      placeholder="Message text..."
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    />
                    <input 
                      type="text" 
                      value={msg.link}
                      onChange={(e) => updateMessage(idx, 'link', e.target.value)}
                      placeholder="Link URL (optional)"
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <button onClick={() => removeMessage(idx)} className="text-red-400 hover:text-red-300 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Background Color</label>
              <div className="flex gap-2">
                <input 
                  type="color" 
                  value={settings.background_color}
                  onChange={(e) => setSettings({...settings, background_color: e.target.value})}
                  className="w-10 h-10 cursor-pointer"
                />
                <input 
                  type="text" 
                  value={settings.background_color}
                  onChange={(e) => setSettings({...settings, background_color: e.target.value})}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-2">Text Color</label>
              <div className="flex gap-2">
                <input 
                  type="color" 
                  value={settings.text_color}
                  onChange={(e) => setSettings({...settings, text_color: e.target.value})}
                  className="w-10 h-10 cursor-pointer"
                />
                <input 
                  type="text" 
                  value={settings.text_color}
                  onChange={(e) => setSettings({...settings, text_color: e.target.value})}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {/* Auto Scroll */}
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={settings.auto_scroll}
                onChange={(e) => setSettings({...settings, auto_scroll: e.target.checked})}
                className="w-4 h-4 accent-bone-white"
              />
              <span className="text-sm">Auto-scroll messages</span>
            </label>
            {settings.auto_scroll && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-ash-grey">Speed (seconds):</label>
                <input 
                  type="number" 
                  value={settings.scroll_speed}
                  onChange={(e) => setSettings({...settings, scroll_speed: parseInt(e.target.value) || 5})}
                  min={2}
                  max={15}
                  className="w-16 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-sm"
                />
              </div>
            )}
          </div>

          {/* Size Adjuster */}
          <div className="border-t border-ash-grey/20 pt-6">
            <h4 className="text-sm uppercase text-ash-grey mb-4">Size Settings</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Bar Height (px)</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="range" 
                    min="30" 
                    max="60" 
                    value={settings.height || 40}
                    onChange={(e) => setSettings({...settings, height: parseInt(e.target.value)})}
                    className="flex-1"
                  />
                  <input 
                    type="number" 
                    value={settings.height || 40}
                    onChange={(e) => setSettings({...settings, height: parseInt(e.target.value) || 40})}
                    className="w-16 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-sm text-center"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Font Size - Desktop (px)</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="range" 
                    min="10" 
                    max="18" 
                    value={settings.font_size_desktop || 14}
                    onChange={(e) => setSettings({...settings, font_size_desktop: parseInt(e.target.value)})}
                    className="flex-1"
                  />
                  <input 
                    type="number" 
                    value={settings.font_size_desktop || 14}
                    onChange={(e) => setSettings({...settings, font_size_desktop: parseInt(e.target.value) || 14})}
                    className="w-16 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-sm text-center"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-2">Font Size - Mobile (px)</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="range" 
                    min="8" 
                    max="16" 
                    value={settings.font_size_mobile || 12}
                    onChange={(e) => setSettings({...settings, font_size_mobile: parseInt(e.target.value)})}
                    className="flex-1"
                  />
                  <input 
                    type="number" 
                    value={settings.font_size_mobile || 12}
                    onChange={(e) => setSettings({...settings, font_size_mobile: parseInt(e.target.value) || 12})}
                    className="w-16 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-sm text-center"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div>
            <p className="text-xs text-ash-grey uppercase mb-2">Preview</p>
            <div 
              className="text-center flex items-center justify-center"
              style={{ 
                backgroundColor: settings.background_color, 
                color: settings.text_color,
                minHeight: `${settings.height || 40}px`,
                fontSize: `${settings.font_size_desktop || 14}px`
              }}
            >
              {settings.messages.filter(m => m.is_active).map(m => m.text).join(' • ') || 'No active messages'}
            </div>
          </div>
        </div>
      )}

      <button 
        onClick={handleSave}
        disabled={loading}
        className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
      >
        <Save className="w-4 h-4" />
        {loading ? 'Saving...' : 'Save Announcement Settings'}
      </button>
    </div>
  );
};

// ============= Grid Preset Settings =============
export const GridSettings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/grid-settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch grid settings:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/grid-settings`, settings);
      toast.success('Grid settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  if (!settings) return <div className="text-center py-8 text-ash-grey">Loading...</div>;

  const presetNames = Object.keys(settings.presets);

  return (
    <div className="bg-ash-grey/10 border border-ash-grey/20 p-6" data-testid="grid-settings">
      <h3 className="font-syne font-bold text-lg uppercase mb-6">Product Grid Presets</h3>
      
      {/* Preset Selector per Device */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Desktop Preset</label>
          <select 
            value={settings.active_preset_desktop}
            onChange={(e) => setSettings({...settings, active_preset_desktop: e.target.value})}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
          >
            {presetNames.map(name => (
              <option key={name} value={name}>{name.charAt(0).toUpperCase() + name.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Tablet Preset</label>
          <select 
            value={settings.active_preset_tablet}
            onChange={(e) => setSettings({...settings, active_preset_tablet: e.target.value})}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
          >
            {presetNames.map(name => (
              <option key={name} value={name}>{name.charAt(0).toUpperCase() + name.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Mobile Preset</label>
          <select 
            value={settings.active_preset_mobile}
            onChange={(e) => setSettings({...settings, active_preset_mobile: e.target.value})}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-2 text-sm"
          >
            {presetNames.map(name => (
              <option key={name} value={name}>{name.charAt(0).toUpperCase() + name.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Preset Previews */}
      <div className="space-y-4">
        <p className="text-xs text-ash-grey uppercase">Preset Configurations</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {presetNames.map(name => {
            const preset = settings.presets[name];
            return (
              <div key={name} className="bg-ash-grey/5 border border-ash-grey/20 p-4 text-center">
                {/* Visual Preview */}
                <div className="mb-3 flex justify-center">
                  <div className={`grid gap-1`} style={{ gridTemplateColumns: `repeat(${preset.columns_desktop}, 1fr)`, width: '60px' }}>
                    {Array(preset.columns_desktop * 2).fill(0).map((_, i) => (
                      <div key={i} className="bg-ash-grey/40 aspect-square" />
                    ))}
                  </div>
                </div>
                <p className="font-bold text-sm mb-2">{name.charAt(0).toUpperCase() + name.slice(1)}</p>
                <p className="text-xs text-ash-grey">
                  {preset.columns_desktop}/{preset.columns_tablet}/{preset.columns_mobile} cols
                </p>
                <p className="text-xs text-ash-grey">{preset.gap}px gap • {preset.image_ratio}</p>
              </div>
            );
          })}
        </div>
      </div>

      <button 
        onClick={handleSave}
        disabled={loading}
        className="mt-6 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
      >
        <Save className="w-4 h-4" />
        {loading ? 'Saving...' : 'Save Grid Settings'}
      </button>
    </div>
  );
};

// ============= Expense Management =============
export const ExpenseManagement = () => {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [profitLoss, setProfitLoss] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [newExpense, setNewExpense] = useState({ 
    category_id: '', 
    amount: '', 
    notes: '',
    expense_date: new Date().toISOString().split('T')[0], // Default to today
    payment_mode: '',
    transaction_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState('expense_date'); // expense_date, amount, category
  const [sortOrder, setSortOrder] = useState('desc');
  const [searchTxn, setSearchTxn] = useState('');

  // Payment mode options
  const paymentModes = [
    { value: '', label: 'Select Payment Mode' },
    { value: 'upi', label: 'UPI' },
    { value: 'bank_transfer', label: 'Bank Transfer (NEFT/IMPS/RTGS)' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' },
    { value: 'cash', label: 'Cash' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'wallet', label: 'Digital Wallet' },
    { value: 'other', label: 'Other' }
  ];

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchExpenses();
    fetchProfitLoss();
  }, [selectedMonth, selectedYear]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/admin/expense-categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchExpenses = async () => {
    try {
      const response = await axios.get(`${API}/admin/expenses?month=${selectedMonth}&year=${selectedYear}`);
      setExpenses(response.data);
    } catch (error) {
      console.error('Failed to fetch expenses:', error);
    }
  };

  const fetchProfitLoss = async () => {
    try {
      const response = await axios.get(`${API}/admin/profit-loss?month=${selectedMonth}&year=${selectedYear}`);
      setProfitLoss(response.data);
    } catch (error) {
      console.error('Failed to fetch profit/loss:', error);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.name) return;
    try {
      await axios.post(`${API}/admin/expense-categories`, newCategory);
      toast.success('Category added');
      setNewCategory({ name: '', description: '' });
      setShowAddCategory(false);
      fetchCategories();
    } catch (error) {
      toast.error('Failed to add category');
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category and all its expenses?')) return;
    try {
      await axios.delete(`${API}/admin/expense-categories/${catId}`);
      toast.success('Category deleted');
      fetchCategories();
      fetchExpenses();
      fetchProfitLoss();
    } catch (error) {
      toast.error('Failed to delete category');
    }
  };

  const handleAddExpense = async () => {
    if (!newExpense.category_id || !newExpense.amount) return;
    const cat = categories.find(c => c.id === newExpense.category_id);
    try {
      await axios.post(`${API}/admin/expenses`, {
        ...newExpense,
        category_name: cat?.name || '',
        month: selectedMonth,
        year: selectedYear
      });
      toast.success('Expense added');
      setNewExpense({ 
        category_id: '', 
        amount: '', 
        notes: '',
        expense_date: new Date().toISOString().split('T')[0],
        payment_mode: '',
        transaction_id: ''
      });
      setShowAddExpense(false);
      fetchExpenses();
      fetchProfitLoss();
    } catch (error) {
      toast.error('Failed to add expense');
    }
  };

  const handleDeleteExpense = async (expId) => {
    try {
      await axios.delete(`${API}/admin/expenses/${expId}`);
      toast.success('Expense deleted');
      fetchExpenses();
      fetchProfitLoss();
    } catch (error) {
      toast.error('Failed to delete expense');
    }
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <div className="space-y-6" data-testid="expense-management">
      <div className="flex items-center justify-between">
        <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Financial Overview</h2>
        
        {/* Month/Year Selector */}
        <div className="flex items-center gap-2">
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
          >
            {months.map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>
          <select 
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Profit/Loss Summary */}
      {profitLoss && (
        <div className="space-y-4">
          {/* Main KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 text-center">
              <p className="text-xs text-ash-grey uppercase mb-1">Gross Revenue</p>
              <p className="font-syne font-bold text-xl text-green-400">₹{profitLoss.gross_revenue.toLocaleString()}</p>
            </div>
            <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 text-center">
              <p className="text-xs text-ash-grey uppercase mb-1">GST Collected</p>
              <p className="font-syne font-bold text-xl text-yellow-400">₹{profitLoss.gst_collected.toLocaleString()}</p>
            </div>
            <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 text-center">
              <p className="text-xs text-ash-grey uppercase mb-1">Net Revenue</p>
              <p className="font-syne font-bold text-xl">₹{profitLoss.net_revenue.toLocaleString()}</p>
            </div>
            <div className="bg-ash-grey/10 border border-ash-grey/20 p-4 text-center">
              <p className="text-xs text-ash-grey uppercase mb-1">Total Expenses</p>
              <p className="font-syne font-bold text-xl text-red-400">₹{profitLoss.total_expenses.toLocaleString()}</p>
            </div>
            <div className={`border p-4 text-center ${profitLoss.is_profit ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
              <p className="text-xs text-ash-grey uppercase mb-1 flex items-center justify-center gap-1">
                {profitLoss.is_profit ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                Net {profitLoss.is_profit ? 'Profit' : 'Loss'}
              </p>
              <p className={`font-syne font-bold text-2xl ${profitLoss.is_profit ? 'text-green-400' : 'text-red-400'}`}>
                ₹{Math.abs(profitLoss.net_profit).toLocaleString()}
              </p>
            </div>
          </div>

          {/* EBITDA KPI Card */}
          <div className={`border p-4 ${(profitLoss.ebitda || 0) >= 0 ? 'bg-blue-500/10 border-blue-500/30' : 'bg-orange-500/10 border-orange-500/30'}`} data-testid="ebitda-card">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="text-center md:text-left">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-xs text-ash-grey uppercase">EBITDA</p>
                    <div className="relative group">
                      <Info className="w-3.5 h-3.5 text-ash-grey cursor-help" />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-dheet-black border border-ash-grey/30 text-xs text-bone-white opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 shadow-xl">
                        <p className="font-bold mb-1">EBITDA (Earnings Before Interest, Taxes, Depreciation & Amortization)</p>
                        <p className="text-ash-grey mb-2">A key profitability metric showing operational performance excluding non-cash expenses and financing costs.</p>
                        <p className="font-mono text-green-400">Formula: Net Revenue − Operating Expenses</p>
                        <p className="text-ash-grey mt-1 text-[10px]">*GST, interest, depreciation & amortization are excluded</p>
                      </div>
                    </div>
                  </div>
                  <p className={`font-syne font-bold text-2xl md:text-3xl ${(profitLoss.ebitda || 0) >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                    {(profitLoss.ebitda || 0) < 0 ? '-' : ''}₹{Math.abs(profitLoss.ebitda || 0).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 md:gap-6">
                <div className="text-center">
                  <div className="flex items-center gap-2 mb-1 justify-center">
                    <p className="text-xs text-ash-grey uppercase">EBITDA %</p>
                    <div className="relative group">
                      <Info className="w-3.5 h-3.5 text-ash-grey cursor-help" />
                      <div className="absolute bottom-full right-0 md:left-1/2 md:-translate-x-1/2 mb-2 w-64 p-3 bg-dheet-black border border-ash-grey/30 text-xs text-bone-white opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 shadow-xl">
                        <p className="font-bold mb-1">EBITDA Margin</p>
                        <p className="text-ash-grey mb-2">Shows what percentage of revenue converts to operational earnings.</p>
                        <p className="font-mono text-green-400">Formula: (EBITDA ÷ Net Revenue) × 100</p>
                        <p className="text-ash-grey mt-1 text-[10px]">Higher % = better operational efficiency</p>
                      </div>
                    </div>
                  </div>
                  <p className={`font-syne font-bold text-2xl md:text-3xl ${(profitLoss.ebitda_percentage || 0) >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                    {(profitLoss.ebitda_percentage || 0).toFixed(1)}%
                  </p>
                </div>
                <div className="hidden md:block h-12 w-px bg-ash-grey/30"></div>
                <div className="text-center hidden md:block">
                  <p className="text-xs text-ash-grey uppercase mb-1">Status</p>
                  <p className={`text-sm font-bold uppercase ${(profitLoss.ebitda || 0) >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                    {(profitLoss.ebitda || 0) >= 0 ? '✓ Positive' : '⚠ Negative'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expense Categories & Entries */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Categories */}
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold uppercase">Expense Categories</h3>
            <button onClick={() => setShowAddCategory(true)} className="text-xs text-bone-white flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          
          {showAddCategory && (
            <div className="mb-4 p-3 bg-ash-grey/5 border border-ash-grey/10 space-y-2">
              <input 
                type="text" 
                value={newCategory.name}
                onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                placeholder="Category name"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
              <input 
                type="text" 
                value={newCategory.description}
                onChange={(e) => setNewCategory({...newCategory, description: e.target.value})}
                placeholder="Description (optional)"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button onClick={handleAddCategory} className="flex-1 bg-bone-white text-dheet-black py-2 text-xs font-bold uppercase">Save</button>
                <button onClick={() => setShowAddCategory(false)} className="px-4 text-ash-grey">Cancel</button>
              </div>
            </div>
          )}

          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {categories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-2 bg-ash-grey/5 border border-ash-grey/10">
                <div>
                  <p className="text-sm font-medium">{cat.name}</p>
                  {cat.description && <p className="text-xs text-ash-grey">{cat.description}</p>}
                </div>
                <button onClick={() => handleDeleteCategory(cat.id)} className="text-red-400 hover:text-red-300 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Expenses for Selected Month */}
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold uppercase">Expenses ({months[selectedMonth - 1]} {selectedYear})</h3>
            <button onClick={() => setShowAddExpense(true)} className="text-xs text-bone-white flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          {showAddExpense && (
            <div className="mb-4 p-3 bg-ash-grey/5 border border-ash-grey/10 space-y-3">
              {/* Row 1: Category */}
              <select 
                value={newExpense.category_id}
                onChange={(e) => setNewExpense({...newExpense, category_id: e.target.value})}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                data-testid="expense-category-select"
              >
                <option value="">Select Category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              
              {/* Row 2: Description/Notes */}
              <input 
                type="text" 
                value={newExpense.notes}
                onChange={(e) => setNewExpense({...newExpense, notes: e.target.value})}
                placeholder="Description / Notes (optional)"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                data-testid="expense-notes-input"
              />
              
              {/* Row 3: Expense Date */}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-1">
                  <Calendar className="w-3 h-3 inline mr-1" />
                  Expense Date
                </label>
                <input 
                  type="date" 
                  value={newExpense.expense_date}
                  onChange={(e) => setNewExpense({...newExpense, expense_date: e.target.value})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                  data-testid="expense-date-input"
                />
              </div>
              
              {/* Row 4: Amount */}
              <input 
                type="number" 
                value={newExpense.amount}
                onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                placeholder="Amount (₹)"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                data-testid="expense-amount-input"
              />
              
              {/* Row 5: Payment Mode */}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-1">
                  <CreditCard className="w-3 h-3 inline mr-1" />
                  Payment Mode
                </label>
                <select 
                  value={newExpense.payment_mode}
                  onChange={(e) => setNewExpense({...newExpense, payment_mode: e.target.value})}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                  data-testid="expense-payment-mode-select"
                >
                  {paymentModes.map(mode => (
                    <option key={mode.value} value={mode.value}>{mode.label}</option>
                  ))}
                </select>
              </div>
              
              {/* Row 6: Transaction ID / Reference */}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-1">
                  Transaction ID / Reference (Recommended)
                </label>
                <input 
                  type="text" 
                  value={newExpense.transaction_id}
                  onChange={(e) => setNewExpense({...newExpense, transaction_id: e.target.value})}
                  placeholder="UPI Ref / Bank Ref / Card Txn ID"
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
                  data-testid="expense-transaction-id-input"
                />
              </div>
              
              <div className="flex gap-2 pt-2">
                <button onClick={handleAddExpense} className="flex-1 bg-bone-white text-dheet-black py-2 text-xs font-bold uppercase">Save</button>
                <button onClick={() => setShowAddExpense(false)} className="px-4 text-ash-grey">Cancel</button>
              </div>
            </div>
          )}

          {/* Sort & Search Controls */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="flex items-center gap-1 text-xs">
              <span className="text-ash-grey">Sort:</span>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs"
              >
                <option value="expense_date">Date</option>
                <option value="amount">Amount</option>
                <option value="category_name">Category</option>
              </select>
              <button 
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="p-1 hover:bg-ash-grey/20"
              >
                {sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
            <div className="flex-1 min-w-[150px]">
              <div className="relative">
                <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-ash-grey" />
                <input 
                  type="text"
                  value={searchTxn}
                  onChange={(e) => setSearchTxn(e.target.value)}
                  placeholder="Search Txn ID..."
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-7 pr-2 py-1 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {expenses.length > 0 ? 
              expenses
                .filter(exp => !searchTxn || (exp.transaction_id && exp.transaction_id.toLowerCase().includes(searchTxn.toLowerCase())))
                .sort((a, b) => {
                  let comparison = 0;
                  if (sortBy === 'expense_date') {
                    comparison = (a.expense_date || '').localeCompare(b.expense_date || '');
                  } else if (sortBy === 'amount') {
                    comparison = (a.amount || 0) - (b.amount || 0);
                  } else if (sortBy === 'category_name') {
                    comparison = (a.category_name || '').localeCompare(b.category_name || '');
                  }
                  return sortOrder === 'asc' ? comparison : -comparison;
                })
                .map(exp => (
              <div key={exp.id} className="p-3 bg-ash-grey/5 border border-ash-grey/10" data-testid={`expense-item-${exp.id}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium">{exp.category_name}</p>
                      {exp.expense_date && (
                        <span className="text-xs text-ash-grey bg-ash-grey/10 px-2 py-0.5 rounded">
                          <Calendar className="w-3 h-3 inline mr-1" />
                          {new Date(exp.expense_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      )}
                    </div>
                    {exp.notes && <p className="text-xs text-ash-grey mb-1">{exp.notes}</p>}
                    <div className="flex flex-wrap gap-2 mt-1">
                      {exp.payment_mode && (
                        <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                          <CreditCard className="w-3 h-3 inline mr-1" />
                          {paymentModes.find(m => m.value === exp.payment_mode)?.label || exp.payment_mode}
                        </span>
                      )}
                      {exp.transaction_id && (
                        <span className="text-xs text-green-400 bg-green-500/10 px-2 py-0.5 rounded font-mono">
                          Ref: {exp.transaction_id}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    <span className="font-bold text-red-400">₹{exp.amount.toLocaleString()}</span>
                    <button onClick={() => handleDeleteExpense(exp.id)} className="text-red-400 hover:text-red-300 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )) : (
              <p className="text-center text-ash-grey py-4">No expenses recorded</p>
            )}
          </div>
        </div>
      </div>

      {/* Expense by Category Breakdown */}
      {profitLoss && Object.keys(profitLoss.expense_by_category).length > 0 && (
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <h3 className="font-bold uppercase mb-4">Expense Breakdown</h3>
          <div className="space-y-2">
            {Object.entries(profitLoss.expense_by_category).map(([cat, amount]) => (
              <div key={cat} className="flex items-center justify-between">
                <span className="text-sm">{cat}</span>
                <span className="font-mono text-red-400">₹{amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============= Header Size Adjuster =============
export const HeaderSettings = () => {
  const [settings, setSettings] = useState({
    height_desktop: 70,
    height_mobile: 60,
    logo_max_height_desktop: 40,
    logo_max_height_mobile: 32,
    padding_x_desktop: 32,
    padding_x_mobile: 16,
    sticky: true,
    transparent_on_home: false,
    background_color: '#0E0E0E',
    text_color: '#EDE9E2'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/header-settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch header settings:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/admin/header-settings`, settings);
      toast.success('Header settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-ash-grey/10 border border-ash-grey/20 p-6" data-testid="header-settings">
      <h3 className="font-syne font-bold text-lg uppercase mb-6">Header Size & Appearance</h3>
      
      {/* Height Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Header Height - Desktop (px)</label>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="50" 
              max="120" 
              value={settings.height_desktop}
              onChange={(e) => setSettings({...settings, height_desktop: parseInt(e.target.value)})}
              className="flex-1"
            />
            <input 
              type="number" 
              value={settings.height_desktop}
              onChange={(e) => setSettings({...settings, height_desktop: parseInt(e.target.value) || 70})}
              className="w-20 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Header Height - Mobile (px)</label>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="40" 
              max="100" 
              value={settings.height_mobile}
              onChange={(e) => setSettings({...settings, height_mobile: parseInt(e.target.value)})}
              className="flex-1"
            />
            <input 
              type="number" 
              value={settings.height_mobile}
              onChange={(e) => setSettings({...settings, height_mobile: parseInt(e.target.value) || 60})}
              className="w-20 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center"
            />
          </div>
        </div>
      </div>

      {/* Logo Size Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Logo Max Height - Desktop (px)</label>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="20" 
              max="80" 
              value={settings.logo_max_height_desktop}
              onChange={(e) => setSettings({...settings, logo_max_height_desktop: parseInt(e.target.value)})}
              className="flex-1"
            />
            <input 
              type="number" 
              value={settings.logo_max_height_desktop}
              onChange={(e) => setSettings({...settings, logo_max_height_desktop: parseInt(e.target.value) || 40})}
              className="w-20 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Logo Max Height - Mobile (px)</label>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="16" 
              max="60" 
              value={settings.logo_max_height_mobile}
              onChange={(e) => setSettings({...settings, logo_max_height_mobile: parseInt(e.target.value)})}
              className="flex-1"
            />
            <input 
              type="number" 
              value={settings.logo_max_height_mobile}
              onChange={(e) => setSettings({...settings, logo_max_height_mobile: parseInt(e.target.value) || 32})}
              className="w-20 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center"
            />
          </div>
        </div>
      </div>

      {/* Padding Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Horizontal Padding - Desktop (px)</label>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="16" 
              max="64" 
              value={settings.padding_x_desktop}
              onChange={(e) => setSettings({...settings, padding_x_desktop: parseInt(e.target.value)})}
              className="flex-1"
            />
            <input 
              type="number" 
              value={settings.padding_x_desktop}
              onChange={(e) => setSettings({...settings, padding_x_desktop: parseInt(e.target.value) || 32})}
              className="w-20 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Horizontal Padding - Mobile (px)</label>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="8" 
              max="32" 
              value={settings.padding_x_mobile}
              onChange={(e) => setSettings({...settings, padding_x_mobile: parseInt(e.target.value)})}
              className="flex-1"
            />
            <input 
              type="number" 
              value={settings.padding_x_mobile}
              onChange={(e) => setSettings({...settings, padding_x_mobile: parseInt(e.target.value) || 16})}
              className="w-20 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-center"
            />
          </div>
        </div>
      </div>

      {/* Toggle Options */}
      <div className="space-y-4 mb-6">
        <label className="flex items-center gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            checked={settings.sticky}
            onChange={(e) => setSettings({...settings, sticky: e.target.checked})}
            className="w-5 h-5 accent-bone-white"
          />
          <span>Sticky Header (stays visible on scroll)</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            checked={settings.transparent_on_home}
            onChange={(e) => setSettings({...settings, transparent_on_home: e.target.checked})}
            className="w-5 h-5 accent-bone-white"
          />
          <span>Transparent Header on Homepage</span>
        </label>
      </div>

      {/* Color Settings */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Background Color</label>
          <div className="flex gap-2">
            <input 
              type="color" 
              value={settings.background_color}
              onChange={(e) => setSettings({...settings, background_color: e.target.value})}
              className="w-10 h-10 cursor-pointer"
            />
            <input 
              type="text" 
              value={settings.background_color}
              onChange={(e) => setSettings({...settings, background_color: e.target.value})}
              className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-2">Text/Icon Color</label>
          <div className="flex gap-2">
            <input 
              type="color" 
              value={settings.text_color}
              onChange={(e) => setSettings({...settings, text_color: e.target.value})}
              className="w-10 h-10 cursor-pointer"
            />
            <input 
              type="text" 
              value={settings.text_color}
              onChange={(e) => setSettings({...settings, text_color: e.target.value})}
              className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="mb-6">
        <p className="text-xs text-ash-grey uppercase mb-2">Preview</p>
        <div 
          className="flex items-center justify-between"
          style={{ 
            height: `${settings.height_desktop}px`,
            padding: `0 ${settings.padding_x_desktop}px`,
            backgroundColor: settings.background_color,
            color: settings.text_color
          }}
        >
          <div 
            className="bg-bone-white/20" 
            style={{ height: `${settings.logo_max_height_desktop}px`, width: `${settings.logo_max_height_desktop * 2.5}px` }}
          />
          <div className="flex items-center gap-4">
            <span className="text-sm">SHOP</span>
            <span className="text-sm">ABOUT</span>
            <div className="w-5 h-5 rounded-full bg-current opacity-50" />
          </div>
        </div>
      </div>

      <button 
        onClick={handleSave}
        disabled={loading}
        className="bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
      >
        <Save className="w-4 h-4" />
        {loading ? 'Saving...' : 'Save Header Settings'}
      </button>
    </div>
  );
};

export default { CopyrightSettings, AnnouncementSettings, GridSettings, ExpenseManagement, HeaderSettings };
