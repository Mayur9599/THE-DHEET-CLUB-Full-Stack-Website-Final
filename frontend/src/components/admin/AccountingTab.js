/**
 * GST Accounting System - Complete Module
 * Features:
 * - GST Invoice Generator (Sale & Purchase)
 * - Credit Notes & Debit Notes
 * - GSTR Reports (GSTR-1, GSTR-3B, GSTR-2B)
 * - Inventory with Size-Color Variants
 * - Bank Reconciliation
 * - Customer & Supplier Ledgers
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  FileText, Download, Upload, Plus, Trash2, Edit2, Search, Filter,
  ChevronDown, ChevronUp, Printer, RefreshCw, Check, X, AlertCircle,
  Building2, User, Package, IndianRupee, Receipt, CreditCard, ArrowLeftRight,
  FileSpreadsheet, Calendar, Clock, Eye, Copy, ArrowLeft
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// GST Rates for India
const GST_RATES = [0, 5, 12, 18, 28];

// Indian States for GST
const INDIAN_STATES = [
  { code: '01', name: 'Jammu & Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
];

// ============= GST Settings Component =============
export const GSTSettings = ({ token }) => {
  const [settings, setSettings] = useState({
    business_name: '',
    gstin: '',
    pan: '',
    state_code: '27',
    address: '',
    city: '',
    pincode: '',
    phone: '',
    email: '',
    bank_name: '',
    bank_account: '',
    bank_ifsc: '',
    bank_branch: '',
    invoice_prefix: 'INV',
    invoice_start_number: 1,
    current_invoice_number: 1,
    terms_and_conditions: 'Goods once sold will not be taken back.\nSubject to local jurisdiction.',
    hsn_code_default: '6109',
    financial_year: '2025-26'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/admin/gst-settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data) setSettings(prev => ({ ...prev, ...res.data }));
    } catch (err) {
      console.error('Failed to fetch GST settings:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/gst-settings`, settings, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('GST settings saved');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center py-12"><div className="animate-spin w-8 h-8 border-2 border-bone-white border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-syne font-bold text-xl uppercase flex items-center gap-2">
          <Building2 className="w-5 h-5" /> GST & Business Settings
        </h2>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Save Settings
        </button>
      </div>

      {/* Business Details */}
      <div className="bg-ash-grey/5 border border-ash-grey/20 p-4 space-y-4">
        <h3 className="font-bold text-sm uppercase text-bone-white border-b border-ash-grey/20 pb-2">Business Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Business Name *</label>
            <input
              type="text"
              value={settings.business_name}
              onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              placeholder="THE DHEET CLUB"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">GSTIN *</label>
            <input
              type="text"
              value={settings.gstin}
              onChange={(e) => setSettings({ ...settings, gstin: e.target.value.toUpperCase() })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
              placeholder="27XXXXX1234X1ZX"
              maxLength={15}
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">PAN</label>
            <input
              type="text"
              value={settings.pan}
              onChange={(e) => setSettings({ ...settings, pan: e.target.value.toUpperCase() })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
              placeholder="XXXXX1234X"
              maxLength={10}
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">State *</label>
            <select
              value={settings.state_code}
              onChange={(e) => setSettings({ ...settings, state_code: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            >
              {INDIAN_STATES.map(state => (
                <option key={state.code} value={state.code}>{state.code} - {state.name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-ash-grey uppercase mb-1">Address</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              placeholder="Shop No, Building, Street"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">City</label>
            <input
              type="text"
              value={settings.city}
              onChange={(e) => setSettings({ ...settings, city: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Pincode</label>
            <input
              type="text"
              value={settings.pincode}
              onChange={(e) => setSettings({ ...settings, pincode: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              maxLength={6}
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Phone</label>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
        </div>
      </div>

      {/* Bank Details */}
      <div className="bg-ash-grey/5 border border-ash-grey/20 p-4 space-y-4">
        <h3 className="font-bold text-sm uppercase text-bone-white border-b border-ash-grey/20 pb-2">Bank Details (for invoices)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Bank Name</label>
            <input
              type="text"
              value={settings.bank_name}
              onChange={(e) => setSettings({ ...settings, bank_name: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Account Number</label>
            <input
              type="text"
              value={settings.bank_account}
              onChange={(e) => setSettings({ ...settings, bank_account: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">IFSC Code</label>
            <input
              type="text"
              value={settings.bank_ifsc}
              onChange={(e) => setSettings({ ...settings, bank_ifsc: e.target.value.toUpperCase() })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Branch</label>
            <input
              type="text"
              value={settings.bank_branch}
              onChange={(e) => setSettings({ ...settings, bank_branch: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
        </div>
      </div>

      {/* Invoice Settings */}
      <div className="bg-ash-grey/5 border border-ash-grey/20 p-4 space-y-4">
        <h3 className="font-bold text-sm uppercase text-bone-white border-b border-ash-grey/20 pb-2">Invoice Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Invoice Prefix</label>
            <input
              type="text"
              value={settings.invoice_prefix}
              onChange={(e) => setSettings({ ...settings, invoice_prefix: e.target.value.toUpperCase() })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
              placeholder="INV"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Start Number</label>
            <input
              type="number"
              value={settings.invoice_start_number}
              onChange={(e) => setSettings({ ...settings, invoice_start_number: parseInt(e.target.value) || 1 })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Current Number</label>
            <input
              type="number"
              value={settings.current_invoice_number}
              onChange={(e) => setSettings({ ...settings, current_invoice_number: parseInt(e.target.value) || 1 })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Default HSN Code</label>
            <input
              type="text"
              value={settings.hsn_code_default}
              onChange={(e) => setSettings({ ...settings, hsn_code_default: e.target.value })}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
              placeholder="6109"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-ash-grey uppercase mb-1">Terms & Conditions</label>
          <textarea
            value={settings.terms_and_conditions}
            onChange={(e) => setSettings({ ...settings, terms_and_conditions: e.target.value })}
            rows={3}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white resize-none"
          />
        </div>
      </div>
    </div>
  );
};

// ============= Sale Invoice Component =============
export const SaleInvoices = ({ token }) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });

  const fetchInvoices = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (dateFilter.from) params.append('from', dateFilter.from);
      if (dateFilter.to) params.append('to', dateFilter.to);
      
      const res = await axios.get(`${API}/admin/sale-invoices?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInvoices(res.data || []);
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
    } finally {
      setLoading(false);
    }
  }, [token, dateFilter]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  const handleCreateInvoice = async (invoiceData) => {
    try {
      await axios.post(`${API}/admin/sale-invoices`, invoiceData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Invoice created successfully');
      setShowCreateModal(false);
      fetchInvoices();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create invoice');
    }
  };

  const totalAmount = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  const totalGST = invoices.reduce((sum, inv) => sum + (inv.total_gst || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-syne font-bold text-xl uppercase flex items-center gap-2">
          <Receipt className="w-5 h-5" /> Sale Invoices
        </h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={dateFilter.from}
            onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })}
            className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
          />
          <input
            type="date"
            value={dateFilter.to}
            onChange={(e) => setDateFilter({ ...dateFilter, to: e.target.value })}
            className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
          />
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige"
          >
            <Plus className="w-4 h-4" /> New Invoice
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-green-500/10 border border-green-500/30 p-4">
          <p className="text-xs text-green-400 uppercase">Total Invoices</p>
          <p className="text-2xl font-bold text-green-400">{invoices.length}</p>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 p-4">
          <p className="text-xs text-blue-400 uppercase">Total Amount</p>
          <p className="text-2xl font-bold text-blue-400">₹{totalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 p-4">
          <p className="text-xs text-purple-400 uppercase">Total GST</p>
          <p className="text-2xl font-bold text-purple-400">₹{totalGST.toLocaleString()}</p>
        </div>
      </div>

      {/* Invoices List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-bone-white border-t-transparent rounded-full" />
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
          <Receipt className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
          <p className="text-ash-grey">No invoices found</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-4 inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase"
          >
            <Plus className="w-4 h-4" /> Create First Invoice
          </button>
        </div>
      ) : (
        <div className="border border-ash-grey/20">
          <table className="w-full">
            <thead className="bg-ash-grey/10">
              <tr className="text-xs text-ash-grey uppercase">
                <th className="p-3 text-left">Invoice No</th>
                <th className="p-3 text-left">Date</th>
                <th className="p-3 text-left">Customer</th>
                <th className="p-3 text-left">GSTIN</th>
                <th className="p-3 text-right">Taxable</th>
                <th className="p-3 text-right">GST</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-t border-ash-grey/10 hover:bg-ash-grey/5">
                  <td className="p-3 font-mono text-sm">{invoice.invoice_number}</td>
                  <td className="p-3 text-sm">{new Date(invoice.invoice_date).toLocaleDateString()}</td>
                  <td className="p-3 text-sm">{invoice.customer_name}</td>
                  <td className="p-3 font-mono text-xs">{invoice.customer_gstin || '-'}</td>
                  <td className="p-3 text-right text-sm">₹{(invoice.taxable_amount || 0).toLocaleString()}</td>
                  <td className="p-3 text-right text-sm">₹{(invoice.total_gst || 0).toLocaleString()}</td>
                  <td className="p-3 text-right font-bold">₹{(invoice.total_amount || 0).toLocaleString()}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setSelectedInvoice(invoice)}
                        className="p-1.5 text-ash-grey hover:text-bone-white"
                        title="View"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => window.print()}
                        className="p-1.5 text-ash-grey hover:text-bone-white"
                        title="Print"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <CreateInvoiceModal
          token={token}
          onSave={handleCreateInvoice}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* View Invoice Modal */}
      {selectedInvoice && (
        <InvoiceViewModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};

// ============= Create Invoice Modal =============
const CreateInvoiceModal = ({ token, onSave, onClose }) => {
  const [invoice, setInvoice] = useState({
    invoice_type: 'gst', // gst or non_gst
    customer_name: '',
    customer_gstin: '',
    customer_state: '27',
    customer_address: '',
    customer_phone: '',
    customer_email: '',
    items: [],
    discount_percent: 0,
    notes: ''
  });
  const [products, setProducts] = useState([]);
  const [gstSettings, setGstSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, settingsRes] = await Promise.all([
          axios.get(`${API}/admin/products`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API}/admin/gst-settings`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setProducts(productsRes.data || []);
        setGstSettings(settingsRes.data || {});
      } catch (err) {
        console.error('Failed to fetch data:', err);
      }
    };
    fetchData();
  }, [token]);

  const addItem = () => {
    setInvoice({
      ...invoice,
      items: [...invoice.items, {
        id: Date.now(),
        product_id: '',
        product_name: '',
        hsn_code: gstSettings?.hsn_code_default || '6109',
        size: '',
        color: '',
        quantity: 1,
        rate: 0,
        gst_rate: 18,
        discount_percent: 0
      }]
    });
  };

  const updateItem = (id, updates) => {
    setInvoice({
      ...invoice,
      items: invoice.items.map(item => item.id === id ? { ...item, ...updates } : item)
    });
  };

  const removeItem = (id) => {
    setInvoice({
      ...invoice,
      items: invoice.items.filter(item => item.id !== id)
    });
  };

  const selectProduct = (itemId, productId) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      updateItem(itemId, {
        product_id: productId,
        product_name: product.name,
        rate: product.price,
        gst_rate: product.tax_rate || 18
      });
    }
  };

  // Calculate totals
  const isInterState = gstSettings?.state_code !== invoice.customer_state;
  
  const calculateItemTotal = (item) => {
    const baseAmount = item.quantity * item.rate;
    const discountAmount = (baseAmount * item.discount_percent) / 100;
    const taxableAmount = baseAmount - discountAmount;
    const gstAmount = (taxableAmount * item.gst_rate) / 100;
    return {
      baseAmount,
      discountAmount,
      taxableAmount,
      gstAmount,
      total: taxableAmount + gstAmount,
      cgst: isInterState ? 0 : gstAmount / 2,
      sgst: isInterState ? 0 : gstAmount / 2,
      igst: isInterState ? gstAmount : 0
    };
  };

  const totals = invoice.items.reduce((acc, item) => {
    const itemTotals = calculateItemTotal(item);
    return {
      baseAmount: acc.baseAmount + itemTotals.baseAmount,
      discount: acc.discount + itemTotals.discountAmount,
      taxable: acc.taxable + itemTotals.taxableAmount,
      cgst: acc.cgst + itemTotals.cgst,
      sgst: acc.sgst + itemTotals.sgst,
      igst: acc.igst + itemTotals.igst,
      gst: acc.gst + itemTotals.gstAmount,
      total: acc.total + itemTotals.total
    };
  }, { baseAmount: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, gst: 0, total: 0 });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (invoice.items.length === 0) {
      toast.error('Add at least one item');
      return;
    }
    
    setSaving(true);
    try {
      await onSave({
        ...invoice,
        taxable_amount: totals.taxable,
        total_cgst: totals.cgst,
        total_sgst: totals.sgst,
        total_igst: totals.igst,
        total_gst: totals.gst,
        total_amount: totals.total,
        is_inter_state: isInterState
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-dheet-black border border-ash-grey/20 w-full max-w-5xl my-8">
        <div className="flex items-center justify-between p-4 border-b border-ash-grey/20">
          <h2 className="font-syne font-bold text-xl uppercase">Create Sale Invoice</h2>
          <button onClick={onClose} className="text-ash-grey hover:text-bone-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-6">
          {/* Invoice Type */}
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={invoice.invoice_type === 'gst'}
                onChange={() => setInvoice({ ...invoice, invoice_type: 'gst' })}
                className="w-4 h-4"
              />
              <span className="text-sm">GST Invoice</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={invoice.invoice_type === 'non_gst'}
                onChange={() => setInvoice({ ...invoice, invoice_type: 'non_gst' })}
                className="w-4 h-4"
              />
              <span className="text-sm">Non-GST Invoice</span>
            </label>
          </div>

          {/* Customer Details */}
          <div className="bg-ash-grey/5 border border-ash-grey/20 p-4 space-y-4">
            <h3 className="font-bold text-sm uppercase text-bone-white">Customer Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={invoice.customer_name}
                  onChange={(e) => setInvoice({ ...invoice, customer_name: e.target.value })}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                  required
                />
              </div>
              {invoice.invoice_type === 'gst' && (
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-1">Customer GSTIN</label>
                  <input
                    type="text"
                    value={invoice.customer_gstin}
                    onChange={(e) => setInvoice({ ...invoice, customer_gstin: e.target.value.toUpperCase() })}
                    className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-mono"
                    maxLength={15}
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-1">State *</label>
                <select
                  value={invoice.customer_state}
                  onChange={(e) => setInvoice({ ...invoice, customer_state: e.target.value })}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                >
                  {INDIAN_STATES.map(state => (
                    <option key={state.code} value={state.code}>{state.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ash-grey uppercase mb-1">Phone</label>
                <input
                  type="text"
                  value={invoice.customer_phone}
                  onChange={(e) => setInvoice({ ...invoice, customer_phone: e.target.value })}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-ash-grey uppercase mb-1">Address</label>
                <input
                  type="text"
                  value={invoice.customer_address}
                  onChange={(e) => setInvoice({ ...invoice, customer_address: e.target.value })}
                  className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
                />
              </div>
            </div>
            {isInterState && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 p-2 text-xs text-yellow-400">
                ⚠ Inter-State Supply - IGST will be applied
              </div>
            )}
          </div>

          {/* Items */}
          <div className="bg-ash-grey/5 border border-ash-grey/20 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase text-bone-white">Invoice Items</h3>
              <button
                type="button"
                onClick={addItem}
                className="flex items-center gap-1 text-xs bg-bone-white/10 hover:bg-bone-white/20 px-3 py-1.5 text-bone-white"
              >
                <Plus className="w-3 h-3" /> Add Item
              </button>
            </div>

            {invoice.items.length === 0 ? (
              <div className="text-center py-8 text-ash-grey text-sm border border-dashed border-ash-grey/30">
                No items added. Click &quot;Add Item&quot; to start.
              </div>
            ) : (
              <div className="space-y-3">
                {invoice.items.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-end border-b border-ash-grey/10 pb-3">
                    <div className="col-span-3">
                      <label className="block text-xs text-ash-grey mb-1">Product</label>
                      <select
                        value={item.product_id}
                        onChange={(e) => selectProduct(item.id, e.target.value)}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                      >
                        <option value="">Select...</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-1">
                      <label className="block text-xs text-ash-grey mb-1">HSN</label>
                      <input
                        type="text"
                        value={item.hsn_code}
                        onChange={(e) => updateItem(item.id, { hsn_code: e.target.value })}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-xs text-bone-white font-mono"
                      />
                    </div>
                    <div className="col-span-1">
                      <label className="block text-xs text-ash-grey mb-1">Size</label>
                      <select
                        value={item.size}
                        onChange={(e) => updateItem(item.id, { size: e.target.value })}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                      >
                        <option value="">-</option>
                        {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-1">
                      <label className="block text-xs text-ash-grey mb-1">Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, { quantity: parseInt(e.target.value) || 1 })}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white text-center"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-ash-grey mb-1">Rate (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) => updateItem(item.id, { rate: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                      />
                    </div>
                    <div className="col-span-1">
                      <label className="block text-xs text-ash-grey mb-1">GST %</label>
                      <select
                        value={item.gst_rate}
                        onChange={(e) => updateItem(item.id, { gst_rate: parseFloat(e.target.value) })}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                      >
                        {GST_RATES.map(r => (
                          <option key={r} value={r}>{r}%</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-ash-grey mb-1">Total</label>
                      <div className="bg-ash-grey/20 px-2 py-1.5 text-sm font-mono">
                        ₹{calculateItemTotal(item).total.toFixed(2)}
                      </div>
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="bg-ash-grey/5 border border-ash-grey/20 p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-ash-grey text-xs uppercase">Taxable Amount</p>
                <p className="font-mono text-lg">₹{totals.taxable.toFixed(2)}</p>
              </div>
              {!isInterState ? (
                <>
                  <div>
                    <p className="text-ash-grey text-xs uppercase">CGST</p>
                    <p className="font-mono text-lg">₹{totals.cgst.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-ash-grey text-xs uppercase">SGST</p>
                    <p className="font-mono text-lg">₹{totals.sgst.toFixed(2)}</p>
                  </div>
                </>
              ) : (
                <div className="col-span-2">
                  <p className="text-ash-grey text-xs uppercase">IGST</p>
                  <p className="font-mono text-lg">₹{totals.igst.toFixed(2)}</p>
                </div>
              )}
              <div className="bg-green-500/10 p-2 border border-green-500/30">
                <p className="text-green-400 text-xs uppercase">Total Amount</p>
                <p className="font-mono text-2xl font-bold text-green-400">₹{totals.total.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4 border-t border-ash-grey/20">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-bone-white text-dheet-black px-8 py-4 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Create Invoice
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

// ============= Invoice View Modal =============
const InvoiceViewModal = ({ invoice, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white text-black w-full max-w-4xl my-8 p-8" id="invoice-print">
        <div className="flex items-center justify-between mb-4 print:hidden">
          <h2 className="font-bold text-xl">Invoice Preview</h2>
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-black text-white px-4 py-2 text-sm"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
            <button onClick={onClose} className="p-2">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="border-2 border-black p-6">
          {/* Header */}
          <div className="text-center border-b-2 border-black pb-4 mb-4">
            <h1 className="text-2xl font-bold uppercase">{invoice.business_name || 'THE DHEET CLUB'}</h1>
            <p className="text-sm">{invoice.business_address}</p>
            <p className="text-sm font-mono">GSTIN: {invoice.business_gstin}</p>
          </div>

          <h2 className="text-center text-lg font-bold mb-4">TAX INVOICE</h2>

          {/* Invoice Details */}
          <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
            <div>
              <p><strong>Invoice No:</strong> {invoice.invoice_number}</p>
              <p><strong>Date:</strong> {new Date(invoice.invoice_date).toLocaleDateString()}</p>
            </div>
            <div className="text-right">
              <p><strong>Customer:</strong> {invoice.customer_name}</p>
              {invoice.customer_gstin && <p><strong>GSTIN:</strong> {invoice.customer_gstin}</p>}
              <p><strong>State:</strong> {INDIAN_STATES.find(s => s.code === invoice.customer_state)?.name}</p>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full border-collapse border border-black text-sm mb-4">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-black p-2">#</th>
                <th className="border border-black p-2">Description</th>
                <th className="border border-black p-2">HSN</th>
                <th className="border border-black p-2">Size</th>
                <th className="border border-black p-2">Qty</th>
                <th className="border border-black p-2">Rate</th>
                <th className="border border-black p-2">GST%</th>
                <th className="border border-black p-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items?.map((item, idx) => (
                <tr key={idx}>
                  <td className="border border-black p-2 text-center">{idx + 1}</td>
                  <td className="border border-black p-2">{item.product_name}</td>
                  <td className="border border-black p-2 text-center">{item.hsn_code}</td>
                  <td className="border border-black p-2 text-center">{item.size || '-'}</td>
                  <td className="border border-black p-2 text-center">{item.quantity}</td>
                  <td className="border border-black p-2 text-right">₹{item.rate}</td>
                  <td className="border border-black p-2 text-center">{item.gst_rate}%</td>
                  <td className="border border-black p-2 text-right">₹{(item.quantity * item.rate).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 text-sm">
              <div className="flex justify-between py-1">
                <span>Taxable Amount:</span>
                <span>₹{invoice.taxable_amount?.toFixed(2)}</span>
              </div>
              {invoice.is_inter_state ? (
                <div className="flex justify-between py-1">
                  <span>IGST:</span>
                  <span>₹{invoice.total_igst?.toFixed(2)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between py-1">
                    <span>CGST:</span>
                    <span>₹{invoice.total_cgst?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>SGST:</span>
                    <span>₹{invoice.total_sgst?.toFixed(2)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between py-2 border-t-2 border-black font-bold text-lg">
                <span>Total:</span>
                <span>₹{invoice.total_amount?.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-4 border-t border-gray-300 text-xs">
            <p><strong>Terms & Conditions:</strong></p>
            <p className="whitespace-pre-line">{invoice.terms_and_conditions}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============= Purchase Invoices Component =============
const PurchaseInvoices = ({ token }) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/admin/purchase-invoices`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInvoices(res.data || []);
    } catch (err) {
      console.error('Failed to fetch purchase invoices:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  const handleCreateInvoice = async (invoiceData) => {
    try {
      await axios.post(`${API}/admin/purchase-invoices`, invoiceData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Purchase invoice created');
      fetchInvoices();
      setShowCreateModal(false);
    } catch (err) {
      toast.error('Failed to create invoice');
    }
  };

  const totalITC = invoices.reduce((sum, inv) => sum + (inv.itc_claimable || 0), 0);
  const totalAmount = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-syne font-bold text-lg uppercase">Purchase Invoices</h3>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige"
        >
          <Plus className="w-4 h-4" /> New Purchase
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-500/10 border border-blue-500/30 p-4">
          <p className="text-xs text-blue-400 uppercase">Total Purchases</p>
          <p className="text-2xl font-bold text-blue-400">{invoices.length}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 p-4">
          <p className="text-xs text-green-400 uppercase">Total Amount</p>
          <p className="text-2xl font-bold text-green-400">₹{totalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 p-4">
          <p className="text-xs text-purple-400 uppercase">ITC Available</p>
          <p className="text-2xl font-bold text-purple-400">₹{totalITC.toLocaleString()}</p>
        </div>
      </div>

      {/* Invoices List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
          <FileText className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
          <p className="text-ash-grey mb-4">No purchase invoices recorded</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase"
          >
            <Plus className="w-4 h-4" /> Record First Purchase
          </button>
        </div>
      ) : (
        <div className="border border-ash-grey/20 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ash-grey/10">
              <tr className="text-xs text-ash-grey uppercase">
                <th className="p-3 text-left">Invoice No</th>
                <th className="p-3 text-left">Date</th>
                <th className="p-3 text-left">Supplier</th>
                <th className="p-3 text-left">GSTIN</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-right">ITC</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-t border-ash-grey/10 hover:bg-ash-grey/5">
                  <td className="p-3 font-mono text-sm">{inv.invoice_number}</td>
                  <td className="p-3 text-sm">{new Date(inv.invoice_date).toLocaleDateString()}</td>
                  <td className="p-3 text-sm">{inv.supplier_name}</td>
                  <td className="p-3 font-mono text-xs">{inv.supplier_gstin || '-'}</td>
                  <td className="p-3 text-right font-bold">₹{(inv.total_amount || 0).toLocaleString()}</td>
                  <td className="p-3 text-right text-green-400">₹{(inv.itc_claimable || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal - Simplified */}
      {showCreateModal && (
        <PurchaseInvoiceModal
          token={token}
          onSave={handleCreateInvoice}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

// ============= Purchase Invoice Modal =============
const PurchaseInvoiceModal = ({ token, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    invoice_number: '',
    invoice_date: new Date().toISOString().split('T')[0],
    supplier_name: '',
    supplier_gstin: '',
    supplier_state: '27',
    items: [{ description: 'Fabric/Raw Material', hsn_code: '5208', quantity: 1, rate: 0, gst_rate: 5 }],
    total_amount: 0,
    total_gst: 0
  });

  const calculateTotals = () => {
    let taxable = 0, gst = 0;
    formData.items.forEach(item => {
      const lineTotal = item.quantity * item.rate;
      taxable += lineTotal;
      gst += (lineTotal * item.gst_rate) / 100;
    });
    return { taxable, gst, total: taxable + gst };
  };

  const handleAddItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: '', hsn_code: '5208', quantity: 1, rate: 0, gst_rate: 5 }]
    }));
  };

  const handleSave = () => {
    const totals = calculateTotals();
    onSave({
      ...formData,
      taxable_amount: totals.taxable,
      total_gst: totals.gst,
      total_cgst: totals.gst / 2,
      total_sgst: totals.gst / 2,
      total_igst: 0,
      total_amount: totals.total
    });
  };

  const totals = calculateTotals();

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <h3 className="font-syne font-bold text-lg uppercase">Record Purchase Invoice</h3>
          <button onClick={onClose} className="p-2 hover:bg-ash-grey/20"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Invoice Number</label>
              <input
                type="text"
                value={formData.invoice_number}
                onChange={(e) => setFormData(prev => ({ ...prev, invoice_number: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                placeholder="Supplier's Invoice No"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Invoice Date</label>
              <input
                type="date"
                value={formData.invoice_date}
                onChange={(e) => setFormData(prev => ({ ...prev, invoice_date: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Supplier Name</label>
              <input
                type="text"
                value={formData.supplier_name}
                onChange={(e) => setFormData(prev => ({ ...prev, supplier_name: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Supplier GSTIN</label>
              <input
                type="text"
                value={formData.supplier_gstin}
                onChange={(e) => setFormData(prev => ({ ...prev, supplier_gstin: e.target.value.toUpperCase() }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white font-mono"
                placeholder="22AAAAA0000A1Z5"
              />
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-ash-grey uppercase">Items</label>
              <button onClick={handleAddItem} className="text-xs text-blue-400 hover:text-blue-300">+ Add Item</button>
            </div>
            {formData.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-5 gap-2 mb-2">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => {
                    const items = [...formData.items];
                    items[idx].description = e.target.value;
                    setFormData(prev => ({ ...prev, items }));
                  }}
                  className="col-span-2 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                  placeholder="Description"
                />
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => {
                    const items = [...formData.items];
                    items[idx].quantity = parseInt(e.target.value) || 0;
                    setFormData(prev => ({ ...prev, items }));
                  }}
                  className="bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                  placeholder="Qty"
                />
                <input
                  type="number"
                  value={item.rate}
                  onChange={(e) => {
                    const items = [...formData.items];
                    items[idx].rate = parseFloat(e.target.value) || 0;
                    setFormData(prev => ({ ...prev, items }));
                  }}
                  className="bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                  placeholder="Rate"
                />
                <select
                  value={item.gst_rate}
                  onChange={(e) => {
                    const items = [...formData.items];
                    items[idx].gst_rate = parseInt(e.target.value);
                    setFormData(prev => ({ ...prev, items }));
                  }}
                  className="bg-ash-grey/10 border border-ash-grey/20 px-2 py-1.5 text-sm text-bone-white"
                >
                  {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                </select>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="bg-ash-grey/10 p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-ash-grey">Taxable Amount:</span>
              <span className="font-mono">₹{totals.taxable.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ash-grey">GST (ITC Available):</span>
              <span className="font-mono text-green-400">₹{totals.gst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg border-t border-ash-grey/20 pt-2">
              <span>Total:</span>
              <span>₹{totals.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-ash-grey/20 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-ash-grey hover:text-bone-white">Cancel</button>
          <button onClick={handleSave} className="bg-bone-white text-dheet-black px-6 py-2 font-bold uppercase">
            Save Invoice
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= Credit Notes Component =============
const CreditNotes = ({ token }) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const res = await axios.get(`${API}/admin/credit-notes`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotes(res.data || []);
      } catch (err) {
        console.error('Failed to fetch credit notes:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchNotes();
  }, [token]);

  const totalRefunded = notes.reduce((sum, n) => sum + (n.total_amount || 0), 0);
  const totalGSTReversed = notes.reduce((sum, n) => sum + (n.total_gst || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-syne font-bold text-lg uppercase">Credit Notes (Sales Returns)</h3>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-red-500/10 border border-red-500/30 p-4">
          <p className="text-xs text-red-400 uppercase">Total Refunded</p>
          <p className="text-2xl font-bold text-red-400">₹{totalRefunded.toLocaleString()}</p>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 p-4">
          <p className="text-xs text-orange-400 uppercase">GST Reversed</p>
          <p className="text-2xl font-bold text-orange-400">₹{totalGSTReversed.toLocaleString()}</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
          <CreditCard className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
          <p className="text-ash-grey">No credit notes issued</p>
          <p className="text-xs text-ash-grey mt-2">Credit notes are generated from approved returns</p>
        </div>
      ) : (
        <div className="border border-ash-grey/20 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ash-grey/10">
              <tr className="text-xs text-ash-grey uppercase">
                <th className="p-3 text-left">CN Number</th>
                <th className="p-3 text-left">Date</th>
                <th className="p-3 text-left">Original Invoice</th>
                <th className="p-3 text-left">Customer</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-right">GST Reversed</th>
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id} className="border-t border-ash-grey/10 hover:bg-ash-grey/5">
                  <td className="p-3 font-mono text-sm">{note.credit_note_number}</td>
                  <td className="p-3 text-sm">{new Date(note.credit_note_date || note.created_at).toLocaleDateString()}</td>
                  <td className="p-3 font-mono text-xs">{note.original_invoice_number || '-'}</td>
                  <td className="p-3 text-sm">{note.customer_name}</td>
                  <td className="p-3 text-right font-bold text-red-400">₹{(note.total_amount || 0).toLocaleString()}</td>
                  <td className="p-3 text-right text-orange-400">₹{(note.total_gst || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ============= GSTR Reports Component =============
const GSTRReports = ({ token }) => {
  const [activeReport, setActiveReport] = useState('gstr1');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  const fetchReport = async (reportType) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/admin/gstr-reports/${reportType}`, {
        headers: { Authorization: `Bearer ${token}` },
        params: period
      });
      setReportData(res.data);
    } catch (err) {
      toast.error('Failed to fetch report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(activeReport);
  }, [activeReport, period.month, period.year]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="font-syne font-bold text-lg uppercase">GSTR Reports</h3>
        <div className="flex items-center gap-2">
          <select
            value={period.month}
            onChange={(e) => setPeriod(prev => ({ ...prev, month: parseInt(e.target.value) }))}
            className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
          >
            {[...Array(12)].map((_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i).toLocaleString('default', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={period.year}
            onChange={(e) => setPeriod(prev => ({ ...prev, year: parseInt(e.target.value) }))}
            className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
          >
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="flex gap-2">
        {['gstr1', 'gstr3b'].map(type => (
          <button
            key={type}
            onClick={() => setActiveReport(type)}
            className={`px-4 py-2 text-sm font-bold uppercase ${
              activeReport === type ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
            }`}
          >
            {type.toUpperCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
        </div>
      ) : !reportData ? (
        <div className="text-center py-12 text-ash-grey">No data available</div>
      ) : activeReport === 'gstr1' ? (
        <GSTR1Report data={reportData} />
      ) : (
        <GSTR3BReport data={reportData} />
      )}
    </div>
  );
};

// GSTR-1 Report Display
const GSTR1Report = ({ data }) => (
  <div className="space-y-4">
    <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
      <h4 className="font-bold uppercase mb-4">GSTR-1 Summary ({data.period})</h4>
      
      {/* B2B Summary */}
      <div className="mb-4">
        <h5 className="text-sm text-ash-grey uppercase mb-2">B2B Invoices (To Registered Dealers)</h5>
        <div className="grid grid-cols-4 gap-4">
          <div><span className="text-xs text-ash-grey">Count:</span> <span className="font-bold">{data.b2b?.count || 0}</span></div>
          <div><span className="text-xs text-ash-grey">Taxable:</span> <span className="font-bold">₹{(data.b2b?.taxable || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">CGST:</span> <span className="font-bold">₹{(data.b2b?.cgst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">SGST:</span> <span className="font-bold">₹{(data.b2b?.sgst || 0).toLocaleString()}</span></div>
        </div>
      </div>

      {/* B2C Summary */}
      <div className="mb-4">
        <h5 className="text-sm text-ash-grey uppercase mb-2">B2C Small (Unregistered, ≤₹2.5L)</h5>
        <div className="grid grid-cols-3 gap-4">
          <div><span className="text-xs text-ash-grey">Count:</span> <span className="font-bold">{data.b2c_small?.count || 0}</span></div>
          <div><span className="text-xs text-ash-grey">Taxable:</span> <span className="font-bold">₹{(data.b2c_small?.taxable || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">GST:</span> <span className="font-bold">₹{(data.b2c_small?.total_gst || 0).toLocaleString()}</span></div>
        </div>
      </div>

      {/* Credit Notes */}
      {data.credit_notes?.count > 0 && (
        <div className="mb-4">
          <h5 className="text-sm text-red-400 uppercase mb-2">Credit Notes</h5>
          <div className="grid grid-cols-2 gap-4">
            <div><span className="text-xs text-ash-grey">Count:</span> <span className="font-bold">{data.credit_notes.count}</span></div>
            <div><span className="text-xs text-ash-grey">GST Reversed:</span> <span className="font-bold text-red-400">₹{(data.credit_notes.total_gst || 0).toLocaleString()}</span></div>
          </div>
        </div>
      )}

      {/* Totals */}
      <div className="border-t border-ash-grey/20 pt-4 mt-4">
        <h5 className="text-sm text-green-400 uppercase mb-2">Total Tax Liability</h5>
        <div className="grid grid-cols-4 gap-4">
          <div><span className="text-xs text-ash-grey">CGST:</span> <span className="font-bold text-green-400">₹{(data.totals?.total_cgst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">SGST:</span> <span className="font-bold text-green-400">₹{(data.totals?.total_sgst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">IGST:</span> <span className="font-bold text-green-400">₹{(data.totals?.total_igst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">Total:</span> <span className="font-bold text-green-400">₹{(data.totals?.total_gst || 0).toLocaleString()}</span></div>
        </div>
      </div>
    </div>
  </div>
);

// GSTR-3B Report Display
const GSTR3BReport = ({ data }) => (
  <div className="space-y-4">
    <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
      <h4 className="font-bold uppercase mb-4">GSTR-3B Summary ({data.period})</h4>
      
      {/* Outward Supplies */}
      <div className="mb-4">
        <h5 className="text-sm text-blue-400 uppercase mb-2">3.1 Outward Supplies</h5>
        <div className="grid grid-cols-3 gap-4">
          <div><span className="text-xs text-ash-grey">Taxable Value:</span> <span className="font-bold">₹{(data.outward_supplies?.taxable_value || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">IGST:</span> <span className="font-bold">₹{(data.outward_supplies?.igst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">CGST+SGST:</span> <span className="font-bold">₹{((data.outward_supplies?.cgst || 0) + (data.outward_supplies?.sgst || 0)).toLocaleString()}</span></div>
        </div>
      </div>

      {/* ITC Available */}
      <div className="mb-4">
        <h5 className="text-sm text-green-400 uppercase mb-2">4. Eligible ITC</h5>
        <div className="grid grid-cols-3 gap-4">
          <div><span className="text-xs text-ash-grey">IGST:</span> <span className="font-bold text-green-400">₹{(data.itc?.igst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">CGST:</span> <span className="font-bold text-green-400">₹{(data.itc?.cgst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">SGST:</span> <span className="font-bold text-green-400">₹{(data.itc?.sgst || 0).toLocaleString()}</span></div>
        </div>
      </div>

      {/* Net Tax Payable */}
      <div className="border-t border-ash-grey/20 pt-4 mt-4">
        <h5 className="text-sm text-yellow-400 uppercase mb-2">6.1 Net Tax Payable</h5>
        <div className="grid grid-cols-3 gap-4">
          <div><span className="text-xs text-ash-grey">IGST:</span> <span className="font-bold text-yellow-400">₹{(data.net_tax?.igst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">CGST:</span> <span className="font-bold text-yellow-400">₹{(data.net_tax?.cgst || 0).toLocaleString()}</span></div>
          <div><span className="text-xs text-ash-grey">SGST:</span> <span className="font-bold text-yellow-400">₹{(data.net_tax?.sgst || 0).toLocaleString()}</span></div>
        </div>
        <div className="mt-2 text-right">
          <span className="text-lg font-bold text-yellow-400">Total Payable: ₹{(data.net_tax?.total || 0).toLocaleString()}</span>
        </div>
      </div>
    </div>
  </div>
);

// ============= Bank Reconciliation Component =============
const BankReconciliation = ({ token }) => {
  const [statements, setStatements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchStatements = async () => {
      try {
        const res = await axios.get(`${API}/admin/bank-reconciliation/statements`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStatements(res.data || []);
      } catch (err) {
        console.error('Failed to fetch statements:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStatements();
  }, [token]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      await axios.post(`${API}/admin/bank-reconciliation/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Statement uploaded successfully');
      // Refresh statements
      const res = await axios.get(`${API}/admin/bank-reconciliation/statements`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatements(res.data || []);
    } catch (err) {
      toast.error('Failed to upload statement');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-syne font-bold text-lg uppercase">Bank Reconciliation</h3>
        <label className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase cursor-pointer hover:bg-sand-beige">
          {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          Upload Statement
          <input type="file" accept=".csv,.xlsx,.xls" onChange={handleUpload} className="hidden" disabled={uploading} />
        </label>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 p-4">
        <p className="text-sm text-blue-400">
          Upload your bank statement (CSV/Excel) to automatically match transactions with invoices.
          Supported formats: HDFC, ICICI, SBI, Axis, Kotak statement exports.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
        </div>
      ) : statements.length === 0 ? (
        <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
          <ArrowLeftRight className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
          <p className="text-ash-grey mb-4">No bank statements uploaded</p>
          <label className="inline-flex items-center gap-2 bg-bone-white text-dheet-black px-6 py-3 text-sm font-bold uppercase cursor-pointer">
            <Upload className="w-4 h-4" /> Upload First Statement
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleUpload} className="hidden" />
          </label>
        </div>
      ) : (
        <div className="border border-ash-grey/20">
          <table className="w-full">
            <thead className="bg-ash-grey/10">
              <tr className="text-xs text-ash-grey uppercase">
                <th className="p-3 text-left">Upload Date</th>
                <th className="p-3 text-left">File Name</th>
                <th className="p-3 text-right">Transactions</th>
                <th className="p-3 text-right">Matched</th>
                <th className="p-3 text-right">Unmatched</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {statements.map((stmt) => (
                <tr key={stmt.id} className="border-t border-ash-grey/10 hover:bg-ash-grey/5">
                  <td className="p-3 text-sm">{new Date(stmt.uploaded_at).toLocaleDateString()}</td>
                  <td className="p-3 text-sm">{stmt.file_name}</td>
                  <td className="p-3 text-right">{stmt.total_transactions || 0}</td>
                  <td className="p-3 text-right text-green-400">{stmt.matched_count || 0}</td>
                  <td className="p-3 text-right text-yellow-400">{stmt.unmatched_count || 0}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-1 text-xs font-bold uppercase ${
                      stmt.status === 'processed' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {stmt.status || 'pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ============= Main Accounting Tab Component =============
const AccountingTab = ({ token }) => {
  const [activeSection, setActiveSection] = useState('settings');

  const sections = [
    { id: 'settings', label: 'GST Settings', icon: Building2 },
    { id: 'sale-invoices', label: 'Sale Invoices', icon: Receipt },
    { id: 'purchase-invoices', label: 'Purchase Invoices', icon: FileText },
    { id: 'credit-notes', label: 'Credit Notes', icon: CreditCard },
    { id: 'gstr-reports', label: 'GSTR Reports', icon: FileSpreadsheet },
    { id: 'bank-recon', label: 'Bank Reconciliation', icon: ArrowLeftRight },
  ];

  return (
    <div className="space-y-6" data-testid="accounting-tab">
      <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
        <IndianRupee className="w-6 h-6" /> GST & Accounting
      </h2>

      {/* Section Navigation */}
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
      {activeSection === 'settings' && <GSTSettings token={token} />}
      {activeSection === 'sale-invoices' && <SaleInvoices token={token} />}
      {activeSection === 'purchase-invoices' && <PurchaseInvoices token={token} />}
      {activeSection === 'credit-notes' && <CreditNotes token={token} />}
      {activeSection === 'gstr-reports' && <GSTRReports token={token} />}
      {activeSection === 'bank-recon' && <BankReconciliation token={token} />}
    </div>
  );
};

export default AccountingTab;
