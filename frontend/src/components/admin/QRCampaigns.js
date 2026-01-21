/**
 * QR Discount Coupon Campaigns
 * Features:
 * - Create/manage QR code campaigns
 * - Auto-generate single-use codes
 * - Lock codes to first scanner
 * - Track redemptions
 * - Download codes for printing
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  QrCode, Plus, Trash2, Edit2, Download, Eye, RefreshCw, Copy,
  Calendar, Users, Percent, IndianRupee, Lock, Unlock, CheckCircle,
  X, ChevronDown, Settings, Printer, Search
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= QR Campaigns List =============
const CampaignsList = ({ campaigns, loading, onSelect, onDelete, onRefresh }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
        <QrCode className="w-16 h-16 mx-auto mb-4 text-ash-grey" />
        <h3 className="font-syne font-bold text-lg mb-2">No QR Campaigns</h3>
        <p className="text-ash-grey text-sm mb-4">Create your first QR discount campaign to generate unique coupon codes</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {campaigns.map((campaign) => (
        <div key={campaign.id} className="border border-ash-grey/20 bg-ash-grey/5 p-4 hover:border-bone-white/30 transition-colors">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h4 className="font-bold text-lg">{campaign.name}</h4>
              <p className="text-xs text-ash-grey">{campaign.description || 'No description'}</p>
            </div>
            <span className={`px-2 py-1 text-xs font-bold uppercase ${
              campaign.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            }`}>
              {campaign.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>

          {/* Discount Info */}
          <div className="flex items-center gap-2 text-sm mb-3">
            {campaign.discount_type === 'percentage' ? (
              <Percent className="w-4 h-4 text-green-400" />
            ) : (
              <IndianRupee className="w-4 h-4 text-green-400" />
            )}
            <span className="text-green-400 font-bold">
              {campaign.discount_type === 'percentage' 
                ? `${campaign.discount_value}% OFF` 
                : `₹${campaign.discount_value} OFF`}
            </span>
            {campaign.max_discount_cap && (
              <span className="text-xs text-ash-grey">(Max ₹{campaign.max_discount_cap})</span>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-4 text-center">
            <div className="bg-dheet-black p-2">
              <p className="text-lg font-bold text-blue-400">{campaign.total_codes || 0}</p>
              <p className="text-xs text-ash-grey">Total</p>
            </div>
            <div className="bg-dheet-black p-2">
              <p className="text-lg font-bold text-yellow-400">{campaign.locked_codes || 0}</p>
              <p className="text-xs text-ash-grey">Locked</p>
            </div>
            <div className="bg-dheet-black p-2">
              <p className="text-lg font-bold text-green-400">{campaign.redeemed_codes || 0}</p>
              <p className="text-xs text-ash-grey">Used</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSelect(campaign)}
              className="flex-1 flex items-center justify-center gap-2 bg-bone-white text-dheet-black py-2 text-sm font-bold uppercase hover:bg-sand-beige"
            >
              <Eye className="w-4 h-4" /> View
            </button>
            <button
              onClick={() => onDelete(campaign.id)}
              className="p-2 text-red-400 hover:bg-red-500/20"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

// ============= Create Campaign Modal =============
const CreateCampaignModal = ({ token, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 10,
    max_discount_cap: null,
    min_cart_value: 0,
    valid_from: '',
    valid_until: '',
    num_codes: 100,
    code_prefix: 'QR',
    one_per_customer: true,
    single_use: true,
    lock_to_first_scanner: true,
    require_registration: true
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!formData.name) {
      toast.error('Campaign name is required');
      return;
    }
    
    setSaving(true);
    try {
      await axios.post(`${API}/admin/qr-campaigns`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Campaign created with ${formData.num_codes} codes`);
      onSave();
    } catch (err) {
      toast.error('Failed to create campaign');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <h3 className="font-syne font-bold text-lg uppercase flex items-center gap-2">
            <QrCode className="w-5 h-5" /> Create QR Campaign
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-ash-grey/20"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-4">
          {/* Basic Info */}
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Campaign Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              placeholder="Summer Sale QR Codes"
            />
          </div>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white h-20 resize-none"
              placeholder="Describe this campaign..."
            />
          </div>

          {/* Discount Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Discount Type</label>
              <select
                value={formData.discount_type}
                onChange={(e) => setFormData(prev => ({ ...prev, discount_type: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Discount Value</label>
              <input
                type="number"
                value={formData.discount_value}
                onChange={(e) => setFormData(prev => ({ ...prev, discount_value: parseInt(e.target.value) || 0 }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Max Discount Cap (₹)</label>
              <input
                type="number"
                value={formData.max_discount_cap || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, max_discount_cap: parseInt(e.target.value) || null }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                placeholder="No cap"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Min Cart Value (₹)</label>
              <input
                type="number"
                value={formData.min_cart_value}
                onChange={(e) => setFormData(prev => ({ ...prev, min_cart_value: parseInt(e.target.value) || 0 }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              />
            </div>
          </div>

          {/* Validity */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Valid From</label>
              <input
                type="datetime-local"
                value={formData.valid_from}
                onChange={(e) => setFormData(prev => ({ ...prev, valid_from: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Valid Until</label>
              <input
                type="datetime-local"
                value={formData.valid_until}
                onChange={(e) => setFormData(prev => ({ ...prev, valid_until: e.target.value }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
              />
            </div>
          </div>

          {/* Code Generation */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Number of Codes</label>
              <input
                type="number"
                value={formData.num_codes}
                onChange={(e) => setFormData(prev => ({ ...prev, num_codes: parseInt(e.target.value) || 100 }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white"
                min="1"
                max="10000"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Code Prefix</label>
              <input
                type="text"
                value={formData.code_prefix}
                onChange={(e) => setFormData(prev => ({ ...prev, code_prefix: e.target.value.toUpperCase() }))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-bone-white font-mono"
                placeholder="QR"
              />
            </div>
          </div>

          {/* Security Options */}
          <div className="bg-ash-grey/10 p-4 space-y-3">
            <h4 className="text-sm font-bold uppercase text-ash-grey mb-2">Security Options</h4>
            
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.single_use}
                onChange={(e) => setFormData(prev => ({ ...prev, single_use: e.target.checked }))}
                className="w-4 h-4"
              />
              <span className="text-sm">Single use (each code can only be used once)</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.lock_to_first_scanner}
                onChange={(e) => setFormData(prev => ({ ...prev, lock_to_first_scanner: e.target.checked }))}
                className="w-4 h-4"
              />
              <span className="text-sm">Lock to first scanner (prevents sharing)</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.one_per_customer}
                onChange={(e) => setFormData(prev => ({ ...prev, one_per_customer: e.target.checked }))}
                className="w-4 h-4"
              />
              <span className="text-sm">One redemption per customer per campaign</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.require_registration}
                onChange={(e) => setFormData(prev => ({ ...prev, require_registration: e.target.checked }))}
                className="w-4 h-4"
              />
              <span className="text-sm">Require customer registration to redeem</span>
            </label>
          </div>
        </div>

        <div className="p-4 border-t border-ash-grey/20 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-ash-grey hover:text-bone-white">Cancel</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-bone-white text-dheet-black px-6 py-2 font-bold uppercase disabled:opacity-50"
          >
            {saving ? 'Creating...' : `Create ${formData.num_codes} Codes`}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= Campaign Detail View =============
const CampaignDetail = ({ campaign, token, onBack, onRefresh }) => {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, available, locked, redeemed
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState(null);
  const [qrImage, setQrImage] = useState(null);

  const fetchCodes = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/admin/qr-campaigns/${campaign.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCodes(res.data.codes || []);
    } catch (err) {
      console.error('Failed to fetch codes:', err);
    } finally {
      setLoading(false);
    }
  }, [campaign.id, token]);

  useEffect(() => { fetchCodes(); }, [fetchCodes]);

  const filteredCodes = codes.filter(code => {
    if (filter === 'available' && (code.is_redeemed || code.locked_to_customer)) return false;
    if (filter === 'locked' && !code.locked_to_customer) return false;
    if (filter === 'redeemed' && !code.is_redeemed) return false;
    if (search && !code.code.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleShowQR = async (code) => {
    try {
      const res = await axios.get(`${API}/admin/qr-campaigns/${campaign.id}/qr-image/${code.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedCode(code);
      setQrImage(res.data);
    } catch (err) {
      toast.error('Failed to generate QR code');
    }
  };

  const handleDownloadCSV = async () => {
    try {
      const res = await axios.get(`${API}/admin/qr-campaigns/${campaign.id}/download-all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Create and download CSV
      const blob = new Blob([res.data.csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${campaign.name.replace(/\s+/g, '_')}_codes.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('CSV downloaded');
    } catch (err) {
      toast.error('Failed to download codes');
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Code copied!');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button onClick={onBack} className="flex items-center gap-2 text-ash-grey hover:text-bone-white">
          ← Back to Campaigns
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-2 bg-blue-500/20 text-blue-400 px-4 py-2 text-sm font-bold uppercase hover:bg-blue-500/30"
          >
            <Download className="w-4 h-4" /> Download CSV
          </button>
        </div>
      </div>

      {/* Campaign Info */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-syne font-bold text-xl">{campaign.name}</h3>
            <p className="text-sm text-ash-grey">{campaign.description}</p>
          </div>
          <span className={`px-3 py-1 text-sm font-bold uppercase ${
            campaign.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {campaign.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          <div>
            <p className="text-xs text-ash-grey uppercase">Discount</p>
            <p className="font-bold text-green-400">
              {campaign.discount_type === 'percentage' ? `${campaign.discount_value}%` : `₹${campaign.discount_value}`}
              {campaign.max_discount_cap && ` (Max ₹${campaign.max_discount_cap})`}
            </p>
          </div>
          <div>
            <p className="text-xs text-ash-grey uppercase">Min Cart</p>
            <p className="font-bold">₹{campaign.min_cart_value || 0}</p>
          </div>
          <div>
            <p className="text-xs text-ash-grey uppercase">Valid From</p>
            <p className="font-bold text-sm">{campaign.valid_from ? new Date(campaign.valid_from).toLocaleDateString() : 'Anytime'}</p>
          </div>
          <div>
            <p className="text-xs text-ash-grey uppercase">Valid Until</p>
            <p className="font-bold text-sm">{campaign.valid_until ? new Date(campaign.valid_until).toLocaleDateString() : 'No expiry'}</p>
          </div>
        </div>

        {/* Security Settings */}
        <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-ash-grey/20">
          {campaign.single_use && (
            <span className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs uppercase">Single Use</span>
          )}
          {campaign.lock_to_first_scanner && (
            <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs uppercase">Lock to Scanner</span>
          )}
          {campaign.one_per_customer && (
            <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs uppercase">One per Customer</span>
          )}
          {campaign.require_registration && (
            <span className="px-2 py-1 bg-pink-500/20 text-pink-400 text-xs uppercase">Registration Required</span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-3 py-2 text-sm text-bone-white"
            placeholder="Search codes..."
          />
        </div>
        <div className="flex gap-2">
          {['all', 'available', 'locked', 'redeemed'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-bold uppercase ${
                filter === f ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Codes Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
        </div>
      ) : (
        <div className="border border-ash-grey/20 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ash-grey/10">
              <tr className="text-xs text-ash-grey uppercase">
                <th className="p-3 text-left">Code</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Locked To</th>
                <th className="p-3 text-left">Redeemed</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCodes.slice(0, 100).map((code) => (
                <tr key={code.id} className="border-t border-ash-grey/10 hover:bg-ash-grey/5">
                  <td className="p-3">
                    <span className="font-mono font-bold">{code.code}</span>
                  </td>
                  <td className="p-3">
                    {code.is_redeemed ? (
                      <span className="flex items-center gap-1 text-green-400 text-xs">
                        <CheckCircle className="w-3 h-3" /> Redeemed
                      </span>
                    ) : code.locked_to_customer ? (
                      <span className="flex items-center gap-1 text-yellow-400 text-xs">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-blue-400 text-xs">
                        <Unlock className="w-3 h-3" /> Available
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-sm text-ash-grey">
                    {code.locked_to_email || '-'}
                  </td>
                  <td className="p-3 text-sm text-ash-grey">
                    {code.redeemed_at ? new Date(code.redeemed_at).toLocaleString() : '-'}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleShowQR(code)}
                        className="p-1.5 text-ash-grey hover:text-bone-white"
                        title="Show QR"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleCopyCode(code.code)}
                        className="p-1.5 text-ash-grey hover:text-bone-white"
                        title="Copy Code"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredCodes.length > 100 && (
            <div className="p-3 text-center text-sm text-ash-grey bg-ash-grey/5">
              Showing 100 of {filteredCodes.length} codes. Download CSV for full list.
            </div>
          )}
        </div>
      )}

      {/* QR Code Modal */}
      {selectedCode && qrImage && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-dheet-black border border-ash-grey/30 p-6 text-center">
            <h4 className="font-syne font-bold text-lg mb-4">{selectedCode.code}</h4>
            <img src={qrImage.qr_image} alt="QR Code" className="mx-auto mb-4" style={{ width: 200, height: 200 }} />
            <p className="text-xs text-ash-grey mb-4 break-all max-w-xs">{qrImage.url}</p>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = qrImage.qr_image;
                  link.download = `QR_${selectedCode.code}.png`;
                  link.click();
                }}
                className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold"
              >
                <Download className="w-4 h-4" /> Download
              </button>
              <button
                onClick={() => { setSelectedCode(null); setQrImage(null); }}
                className="px-4 py-2 text-ash-grey hover:text-bone-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============= Main QR Campaigns Component =============
const QRCampaigns = ({ token }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const fetchCampaigns = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/admin/qr-campaigns`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCampaigns(res.data || []);
    } catch (err) {
      console.error('Failed to fetch campaigns:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  const handleDelete = async (campaignId) => {
    if (!window.confirm('Delete this campaign and all its codes?')) return;
    
    try {
      await axios.delete(`${API}/admin/qr-campaigns/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Campaign deleted');
      fetchCampaigns();
    } catch (err) {
      toast.error('Failed to delete campaign');
    }
  };

  if (selectedCampaign) {
    return (
      <CampaignDetail
        campaign={selectedCampaign}
        token={token}
        onBack={() => { setSelectedCampaign(null); fetchCampaigns(); }}
        onRefresh={fetchCampaigns}
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="qr-campaigns">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-syne font-bold text-lg uppercase flex items-center gap-2">
          <QrCode className="w-5 h-5" /> QR Coupon Campaigns
        </h3>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {/* Info Banner */}
      <div className="bg-purple-500/10 border border-purple-500/30 p-4">
        <p className="text-sm text-purple-400">
          <strong>QR Campaigns</strong> generate unique, single-use discount codes that can be printed on physical materials (packaging, flyers, business cards). 
          Each code can be locked to the first customer who scans it, preventing sharing.
        </p>
      </div>

      {/* Campaigns List */}
      <CampaignsList
        campaigns={campaigns}
        loading={loading}
        onSelect={setSelectedCampaign}
        onDelete={handleDelete}
        onRefresh={fetchCampaigns}
      />

      {/* Create Modal */}
      {showCreateModal && (
        <CreateCampaignModal
          token={token}
          onSave={() => { setShowCreateModal(false); fetchCampaigns(); }}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

export default QRCampaigns;
