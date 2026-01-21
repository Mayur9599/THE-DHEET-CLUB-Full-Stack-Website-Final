/**
 * BANNER SELECTOR - For assigning existing banners
 * ================================================
 * This component is used by CMS, Homepage Manager, and Campaigns
 * to SELECT/ASSIGN existing banners from Banner Manager.
 * 
 * It does NOT create or edit banners - that's done only in Banner Manager.
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { ImageIcon, Search, X, Check, ExternalLink, RefreshCw } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= Banner Preview Card =============
const BannerPreviewCard = ({ banner, isSelected, onSelect }) => {
  const previewUrl = banner.media?.desktop?.url || banner.media?.tablet?.url || banner.media?.mobile?.url;
  
  return (
    <div
      onClick={() => onSelect(banner)}
      className={`cursor-pointer border-2 transition-all ${
        isSelected ? 'border-green-500 ring-2 ring-green-500/30' : 'border-ash-grey/20 hover:border-ash-grey/40'
      }`}
    >
      <div className="aspect-video bg-dheet-black relative overflow-hidden">
        {previewUrl ? (
          banner.media?.type === 'video' ? (
            <video src={previewUrl} className="w-full h-full object-cover" muted />
          ) : (
            <img src={previewUrl} alt={banner.name} className="w-full h-full object-cover" />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-ash-grey">
            <ImageIcon className="w-8 h-8 opacity-50" />
          </div>
        )}
        
        {isSelected && (
          <div className="absolute top-2 right-2 bg-green-500 rounded-full p-1">
            <Check className="w-4 h-4 text-white" />
          </div>
        )}
        
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
          <p className="text-xs font-bold truncate">{banner.name}</p>
          <p className="text-[10px] text-ash-grey capitalize">{banner.category}</p>
        </div>
      </div>
    </div>
  );
};

// ============= Banner Selector Modal =============
export const BannerSelectorModal = ({ isOpen, onClose, onSelect, selectedBannerId, category = 'all' }) => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState(category);

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/admin/banners`);
      setBanners(res.data || []);
    } catch (err) {
      console.error('Failed to fetch banners:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchBanners();
  }, [isOpen, fetchBanners]);

  const filteredBanners = banners.filter(b => {
    if (!b.is_active) return false; // Only show active banners
    if (filterCategory !== 'all' && b.category !== filterCategory) return false;
    if (search && !b.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <div>
            <h3 className="font-syne font-bold text-lg uppercase">Select Banner</h3>
            <p className="text-xs text-ash-grey">Choose a banner from Banner Manager</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-ash-grey/20">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-ash-grey/20 flex flex-wrap gap-4">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash-grey" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 pl-10 pr-3 py-2 text-sm text-bone-white"
              placeholder="Search banners..."
            />
          </div>
          <div className="flex gap-2">
            {['all', 'homepage', 'campaign', 'page'].map(cat => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 text-xs font-bold uppercase ${
                  filterCategory === cat ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Banners Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
            </div>
          ) : filteredBanners.length === 0 ? (
            <div className="text-center py-12 text-ash-grey">
              <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No banners available</p>
              <p className="text-xs mt-2">Create banners in Banner Manager first</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredBanners.map(banner => (
                <BannerPreviewCard
                  key={banner.id}
                  banner={banner}
                  isSelected={selectedBannerId === banner.id}
                  onSelect={onSelect}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-ash-grey/20 flex items-center justify-between">
          <a
            href="/admin"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
          >
            <ExternalLink className="w-4 h-4" /> Open Banner Manager
          </a>
          <div className="flex gap-2">
            <button
              onClick={() => onSelect(null)}
              className="px-4 py-2 text-ash-grey hover:text-bone-white"
            >
              Clear Selection
            </button>
            <button
              onClick={onClose}
              className="bg-bone-white text-dheet-black px-6 py-2 font-bold uppercase"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============= Inline Banner Selector (for forms) =============
export const BannerSelector = ({ value, onChange, label = 'Select Banner', category = 'all' }) => {
  const [showModal, setShowModal] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);

  useEffect(() => {
    if (value) {
      // Fetch banner details
      axios.get(`${API}/admin/banners`).then(res => {
        const banner = res.data.find(b => b.id === value);
        if (banner) setSelectedBanner(banner);
      });
    } else {
      setSelectedBanner(null);
    }
  }, [value]);

  const handleSelect = (banner) => {
    setSelectedBanner(banner);
    onChange(banner?.id || null);
    setShowModal(false);
  };

  const previewUrl = selectedBanner?.media?.desktop?.url || selectedBanner?.media?.tablet?.url;

  return (
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">{label}</label>
      
      {selectedBanner ? (
        <div className="border border-ash-grey/20 p-3 flex items-center gap-4">
          <div className="w-24 h-16 bg-dheet-black overflow-hidden">
            {previewUrl ? (
              <img src={previewUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ImageIcon className="w-6 h-6 text-ash-grey" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <p className="font-bold text-sm">{selectedBanner.name}</p>
            <p className="text-xs text-ash-grey capitalize">{selectedBanner.category}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowModal(true)}
              className="px-3 py-1.5 text-xs bg-ash-grey/20 text-bone-white hover:bg-ash-grey/30"
            >
              Change
            </button>
            <button
              onClick={() => handleSelect(null)}
              className="px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowModal(true)}
          className="w-full border border-dashed border-ash-grey/30 p-6 text-center hover:border-ash-grey/50 transition-colors"
        >
          <ImageIcon className="w-8 h-8 mx-auto mb-2 text-ash-grey" />
          <p className="text-sm text-ash-grey">Click to select a banner</p>
        </button>
      )}

      <BannerSelectorModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSelect={handleSelect}
        selectedBannerId={value}
        category={category}
      />
    </div>
  );
};

export default BannerSelector;
