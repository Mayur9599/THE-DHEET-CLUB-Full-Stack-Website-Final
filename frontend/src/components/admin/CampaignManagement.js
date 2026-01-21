/**
 * Unified Campaign Management - SINGLE SOURCE OF TRUTH
 * All campaign/promotion controls consolidated here:
 * - Regular Coupons
 * - QR Campaigns
 * 
 * NOTE: Visual Banners are now managed in Banner Manager (separate tab)
 * Campaigns can only ASSIGN existing banners, not create new ones.
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Megaphone, Percent, QrCode, ImageIcon, Plus, Trash2, Edit2, Eye, EyeOff,
  RefreshCw, Tag, Download, Copy, Lock, Unlock, CheckCircle, Search, X, ExternalLink
} from 'lucide-react';
import QRCampaigns from './QRCampaigns';
import { BannerSelector } from './BannerSelector';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= Regular Coupons Component =============
const CouponsManager = ({ onEdit, onAdd }) => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [deleting, setDeleting] = useState(null);

  const fetchCoupons = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/admin/coupons`);
      setCoupons(res.data || []);
    } catch (err) {
      console.error('Failed to fetch coupons:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCoupons(); }, [fetchCoupons]);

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
      active: 'bg-green-500/20 text-green-400',
      expired: 'bg-red-500/20 text-red-400',
      disabled: 'bg-ash-grey/20 text-ash-grey',
      scheduled: 'bg-blue-500/20 text-blue-400',
      exhausted: 'bg-orange-500/20 text-orange-400'
    };
    return styles[status] || styles.disabled;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          {['all', 'active', 'scheduled', 'expired', 'disabled'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs uppercase ${
                filter === f ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button 
          onClick={onAdd}
          className="flex items-center gap-2 bg-bone-white text-dheet-black px-4 py-2 text-xs font-bold uppercase hover:bg-sand-beige"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase">Total</p>
          <p className="text-2xl font-bold">{coupons.length}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 p-4">
          <p className="text-xs text-green-400 uppercase">Active</p>
          <p className="text-2xl font-bold text-green-400">{coupons.filter(c => c.status === 'active').length}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase">Total Uses</p>
          <p className="text-2xl font-bold">{coupons.reduce((sum, c) => sum + (c.used_count || 0), 0)}</p>
        </div>
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <p className="text-xs text-ash-grey uppercase">Discount Given</p>
          <p className="text-2xl font-bold">₹{coupons.reduce((sum, c) => sum + (c.total_discount_given || 0), 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Coupons List */}
      <div className="space-y-3">
        {filteredCoupons.length === 0 ? (
          <div className="text-center py-12 border border-ash-grey/20 bg-ash-grey/5">
            <Tag className="w-12 h-12 mx-auto mb-4 text-ash-grey" />
            <p className="text-ash-grey">No coupons found</p>
          </div>
        ) : (
          filteredCoupons.map(coupon => (
            <div key={coupon.id} className="border border-ash-grey/20 p-4 hover:border-ash-grey/40">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold text-lg">{coupon.code}</span>
                    <span className={`px-2 py-0.5 text-xs uppercase ${getStatusBadge(coupon.status)}`}>
                      {coupon.status}
                    </span>
                    {coupon.first_order_only && (
                      <span className="px-2 py-0.5 text-xs uppercase bg-purple-500/20 text-purple-400">First Order</span>
                    )}
                  </div>
                  <p className="text-sm text-ash-grey">{coupon.description}</p>
                </div>
                
                <div className="flex items-center gap-6 text-center">
                  <div>
                    <p className="text-xs text-ash-grey uppercase">Discount</p>
                    <p className="font-bold text-green-400">
                      {coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}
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
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(coupon)}
                    className={`p-2 ${coupon.is_active ? 'text-yellow-400 hover:bg-yellow-500/20' : 'text-green-400 hover:bg-green-500/20'}`}
                    title={coupon.is_active ? 'Disable' : 'Enable'}
                  >
                    {coupon.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => onEdit(coupon)}
                    className="p-2 text-ash-grey hover:text-bone-white hover:bg-ash-grey/20"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(coupon.id)}
                    disabled={deleting === coupon.id}
                    className="p-2 text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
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

// ============= Main Campaign Management Component =============
const CampaignManagement = ({ token, onEditCoupon, onAddCoupon }) => {
  const [activeTab, setActiveTab] = useState('coupons');

  const tabs = [
    { id: 'coupons', label: 'Discount Coupons', icon: Percent },
    { id: 'qr', label: 'QR Campaigns', icon: QrCode }
  ];

  return (
    <div className="space-y-6" data-testid="campaign-management">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <Megaphone className="w-6 h-6" /> Campaign Management
          </h2>
          <p className="text-sm text-ash-grey mt-1">Manage discount coupons and QR campaigns</p>
        </div>
      </div>

      {/* Info Banner about Banner Manager */}
      <div className="bg-blue-500/10 border border-blue-500/30 p-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-blue-400">
            <strong>Looking for banners?</strong> Visual banners are now managed in the dedicated <strong>Banner Manager</strong> tab.
          </p>
        </div>
        <a
          href="#"
          onClick={(e) => { e.preventDefault(); document.querySelector('[data-testid="tab-banners"]')?.click(); }}
          className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-bold uppercase"
        >
          <ExternalLink className="w-4 h-4" /> Go to Banners
        </a>
      </div>

      {/* Campaign Type Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-ash-grey/20 pb-4">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`campaign-tab-${tab.id}`}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold uppercase transition-colors ${
                activeTab === tab.id
                  ? 'bg-bone-white text-dheet-black'
                  : 'bg-ash-grey/10 text-ash-grey hover:text-bone-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'coupons' && (
        <CouponsManager onEdit={onEditCoupon} onAdd={onAddCoupon} />
      )}
      
      {activeTab === 'qr' && (
        <QRCampaigns token={token} />
      )}
    </div>
  );
};

export default CampaignManagement;
