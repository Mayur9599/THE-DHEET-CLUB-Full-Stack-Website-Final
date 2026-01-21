/**
 * DHEET CLUB HOMEPAGE TEMPLATES
 * =============================
 * Pre-installed, professionally designed homepage system
 * Inspired by Snitch, The Souled Store, Bluorng
 * 
 * Features:
 * - 3 Homepage Variants (Minimal, Campaign-Heavy, Storytelling)
 * - Pre-built sections with content-only editing
 * - Auto-layout with perfect spacing
 * - Fully responsive (auto-scales)
 * - No complex customization needed
 */
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Home, Upload, Save, RefreshCw, Eye, EyeOff, GripVertical, ChevronUp, ChevronDown,
  Image as ImageIcon, Video, Type, ShoppingBag, Star, FileText, Megaphone,
  Sparkles, Zap, BookOpen, Check, X, ExternalLink
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ============= HOMEPAGE VARIANTS =============
const HOMEPAGE_VARIANTS = {
  minimal: {
    id: 'minimal',
    name: 'Minimal / Premium',
    description: 'Clean brand look & everyday sales',
    icon: Sparkles,
    color: 'bg-zinc-500',
    defaultSections: ['hero', 'bestsellers', 'promo_banner', 'seo_content']
  },
  campaign: {
    id: 'campaign',
    name: 'Campaign-Heavy',
    description: 'Sales, discounts, festive offers',
    icon: Zap,
    color: 'bg-orange-500',
    defaultSections: ['hero', 'promo_banner', 'trending', 'bestsellers', 'testimonials', 'seo_content']
  },
  storytelling: {
    id: 'storytelling',
    name: 'Storytelling / Brand',
    description: 'Brand building & repeat customers',
    icon: BookOpen,
    color: 'bg-purple-500',
    defaultSections: ['hero', 'about_brand', 'collections', 'lifestyle_banner', 'testimonials', 'seo_content']
  }
};

// ============= SECTION DEFINITIONS =============
const SECTION_DEFINITIONS = {
  hero: {
    id: 'hero',
    type: 'hero',
    name: 'Hero Section',
    icon: ImageIcon,
    description: 'Full-width banner with headline & CTA',
    defaultContent: {
      headline: 'Fresh Tees. Everyday Style.',
      subheadline: 'Trendy t-shirts designed for daily wear, premium comfort, and effortless style.',
      ctaText: 'Shop New Arrivals',
      ctaLink: '/shop',
      mediaType: 'image',
      mediaUrl: '',
      overlayOpacity: 40
    }
  },
  bestsellers: {
    id: 'bestsellers',
    type: 'products',
    name: 'Bestselling T-Shirts',
    icon: ShoppingBag,
    description: 'Auto-fetch bestselling products',
    defaultContent: {
      headline: 'Bestsellers',
      subheadline: 'Most loved by our customers',
      productSource: 'bestseller',
      productLimit: 8,
      showViewAll: true,
      viewAllLink: '/shop?filter=bestseller'
    }
  },
  trending: {
    id: 'trending',
    type: 'products',
    name: 'Trending Now',
    icon: Zap,
    description: 'Trending products grid',
    defaultContent: {
      headline: 'Trending Now',
      subheadline: 'What everyone\'s wearing',
      productSource: 'featured',
      productLimit: 6,
      showViewAll: true,
      viewAllLink: '/shop?filter=trending'
    }
  },
  promo_banner: {
    id: 'promo_banner',
    type: 'banner',
    name: 'Promotional Banner',
    icon: Megaphone,
    description: 'Campaign/offer banner',
    defaultContent: {
      headline: 'Wear More. Spend Less.',
      subheadline: 'Limited-time deals live now.',
      ctaText: 'Shop the Offers',
      ctaLink: '/shop?sale=true',
      mediaType: 'image',
      mediaUrl: '',
      style: 'dark'
    }
  },
  testimonials: {
    id: 'testimonials',
    type: 'testimonials',
    name: 'Customer Reviews',
    icon: Star,
    description: 'Social proof section',
    defaultContent: {
      headline: 'What Our Customers Say',
      reviews: [
        { name: 'Rahul M.', rating: 5, text: 'Best quality tees I\'ve bought online. Fabric is super soft!', location: 'Mumbai' },
        { name: 'Priya S.', rating: 5, text: 'Love the fits and the designs. Already ordered thrice!', location: 'Bangalore' },
        { name: 'Arjun K.', rating: 5, text: 'Fast delivery, great packaging, and amazing quality.', location: 'Delhi' }
      ]
    }
  },
  about_brand: {
    id: 'about_brand',
    type: 'text',
    name: 'About The Brand',
    icon: BookOpen,
    description: 'Brand story section',
    defaultContent: {
      headline: 'The Dheet Club Story',
      content: 'We started with a simple belief: great fashion should be accessible to everyone. The Dheet Club brings you premium quality t-shirts with modern designs at prices that make sense. No compromises, just pure style.',
      style: 'centered'
    }
  },
  collections: {
    id: 'collections',
    type: 'collections',
    name: 'Shop Collections',
    icon: ShoppingBag,
    description: 'Featured collections grid',
    defaultContent: {
      headline: 'Shop by Collection',
      showAll: true
    }
  },
  lifestyle_banner: {
    id: 'lifestyle_banner',
    type: 'banner',
    name: 'Lifestyle Banner',
    icon: ImageIcon,
    description: 'Brand lifestyle imagery',
    defaultContent: {
      headline: 'Your Everyday T-Shirt, Upgraded.',
      subheadline: 'Premium fabrics. Modern fits. Fast fashion made right.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop',
      mediaType: 'image',
      mediaUrl: '',
      style: 'light'
    }
  },
  seo_content: {
    id: 'seo_content',
    type: 'seo',
    name: 'SEO Content',
    icon: FileText,
    description: 'SEO-optimized text blocks',
    defaultContent: {
      blocks: [
        {
          heading: 'The Dheet Club - Premium Fast Fashion T-Shirts',
          content: 'The Dheet Club is a fast fashion t-shirt brand offering trendy, comfortable, and premium-quality t-shirts designed for everyday wear. Our collections focus on modern styles, clean fits, and affordable pricing, making fashion accessible without compromising on quality.'
        },
        {
          heading: 'Trending T-Shirts for Every Style',
          content: 'From casual everyday t-shirts to statement graphic tees, The Dheet Club brings you fashion that keeps up with trends. Each t-shirt is crafted using premium fabrics and designed to deliver comfort, durability, and style for all occasions.'
        },
        {
          heading: 'Fashion Made Simple',
          content: 'At The Dheet Club, we believe great fashion should be simple, affordable, and confidence-boosting. Our fast fashion approach ensures fresh designs, quick drops, and styles that fit perfectly into your daily wardrobe.'
        }
      ]
    }
  }
};

// ============= SECTION EDITOR COMPONENTS =============
const HeroEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Headline</label>
      <input
        type="text"
        value={content.headline || ''}
        onChange={(e) => onChange({ ...content, headline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white text-lg"
        placeholder="Enter headline..."
      />
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Subheadline</label>
      <textarea
        value={content.subheadline || ''}
        onChange={(e) => onChange({ ...content, subheadline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        rows={2}
        placeholder="Enter subheadline..."
      />
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">CTA Button Text</label>
        <input
          type="text"
          value={content.ctaText || ''}
          onChange={(e) => onChange({ ...content, ctaText: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">CTA Link</label>
        <input
          type="text"
          value={content.ctaLink || ''}
          onChange={(e) => onChange({ ...content, ctaLink: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
          placeholder="/shop"
        />
      </div>
    </div>
    <MediaUploader
      mediaType={content.mediaType}
      mediaUrl={content.mediaUrl}
      onTypeChange={(type) => onChange({ ...content, mediaType: type })}
      onUrlChange={(url) => onChange({ ...content, mediaUrl: url })}
    />
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Overlay Darkness ({content.overlayOpacity || 40}%)</label>
      <input
        type="range"
        min="0"
        max="80"
        value={content.overlayOpacity || 40}
        onChange={(e) => onChange({ ...content, overlayOpacity: parseInt(e.target.value) })}
        className="w-full"
      />
    </div>
  </div>
);

const ProductsEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Section Headline</label>
      <input
        type="text"
        value={content.headline || ''}
        onChange={(e) => onChange({ ...content, headline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Subheadline</label>
      <input
        type="text"
        value={content.subheadline || ''}
        onChange={(e) => onChange({ ...content, subheadline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Product Source</label>
        <select
          value={content.productSource || 'bestseller'}
          onChange={(e) => onChange({ ...content, productSource: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        >
          <option value="bestseller">Bestsellers</option>
          <option value="featured">Featured</option>
          <option value="new_arrival">New Arrivals</option>
          <option value="sale">On Sale</option>
        </select>
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Products to Show</label>
        <select
          value={content.productLimit || 8}
          onChange={(e) => onChange({ ...content, productLimit: parseInt(e.target.value) })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        >
          <option value={4}>4 Products</option>
          <option value={6}>6 Products</option>
          <option value={8}>8 Products</option>
          <option value={12}>12 Products</option>
        </select>
      </div>
    </div>
    <label className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={content.showViewAll || false}
        onChange={(e) => onChange({ ...content, showViewAll: e.target.checked })}
        className="w-5 h-5"
      />
      <span>Show "View All" button</span>
    </label>
  </div>
);

const BannerEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Headline</label>
      <input
        type="text"
        value={content.headline || ''}
        onChange={(e) => onChange({ ...content, headline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Subheadline</label>
      <input
        type="text"
        value={content.subheadline || ''}
        onChange={(e) => onChange({ ...content, subheadline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">CTA Text</label>
        <input
          type="text"
          value={content.ctaText || ''}
          onChange={(e) => onChange({ ...content, ctaText: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">CTA Link</label>
        <input
          type="text"
          value={content.ctaLink || ''}
          onChange={(e) => onChange({ ...content, ctaLink: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Banner Style</label>
      <div className="flex gap-2">
        {['dark', 'light', 'gradient'].map(style => (
          <button
            key={style}
            onClick={() => onChange({ ...content, style })}
            className={`flex-1 py-2 text-sm font-bold uppercase ${
              content.style === style ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
            }`}
          >
            {style}
          </button>
        ))}
      </div>
    </div>
    <MediaUploader
      mediaType={content.mediaType}
      mediaUrl={content.mediaUrl}
      onTypeChange={(type) => onChange({ ...content, mediaType: type })}
      onUrlChange={(url) => onChange({ ...content, mediaUrl: url })}
    />
  </div>
);

const TestimonialsEditor = ({ content, onChange }) => {
  const updateReview = (index, field, value) => {
    const reviews = [...(content.reviews || [])];
    reviews[index] = { ...reviews[index], [field]: value };
    onChange({ ...content, reviews });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-ash-grey uppercase mb-2">Section Headline</label>
        <input
          type="text"
          value={content.headline || ''}
          onChange={(e) => onChange({ ...content, headline: e.target.value })}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        />
      </div>
      <div className="space-y-4">
        <label className="block text-xs text-ash-grey uppercase">Customer Reviews</label>
        {(content.reviews || []).map((review, idx) => (
          <div key={idx} className="p-4 bg-ash-grey/5 border border-ash-grey/20 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={review.name || ''}
                onChange={(e) => updateReview(idx, 'name', e.target.value)}
                placeholder="Customer name"
                className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
              <input
                type="text"
                value={review.location || ''}
                onChange={(e) => updateReview(idx, 'location', e.target.value)}
                placeholder="Location"
                className="bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
              />
            </div>
            <textarea
              value={review.text || ''}
              onChange={(e) => updateReview(idx, 'text', e.target.value)}
              placeholder="Review text..."
              rows={2}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const TextEditor = ({ content, onChange }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Headline</label>
      <input
        type="text"
        value={content.headline || ''}
        onChange={(e) => onChange({ ...content, headline: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
      />
    </div>
    <div>
      <label className="block text-xs text-ash-grey uppercase mb-2">Content</label>
      <textarea
        value={content.content || ''}
        onChange={(e) => onChange({ ...content, content: e.target.value })}
        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-bone-white"
        rows={5}
      />
    </div>
  </div>
);

const SEOEditor = ({ content, onChange }) => {
  const updateBlock = (index, field, value) => {
    const blocks = [...(content.blocks || [])];
    blocks[index] = { ...blocks[index], [field]: value };
    onChange({ ...content, blocks });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-ash-grey">SEO content blocks for search engine optimization</p>
      {(content.blocks || []).map((block, idx) => (
        <div key={idx} className="p-4 bg-ash-grey/5 border border-ash-grey/20 space-y-3">
          <input
            type="text"
            value={block.heading || ''}
            onChange={(e) => updateBlock(idx, 'heading', e.target.value)}
            placeholder="SEO Heading"
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white font-bold"
          />
          <textarea
            value={block.content || ''}
            onChange={(e) => updateBlock(idx, 'content', e.target.value)}
            placeholder="SEO paragraph..."
            rows={3}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm text-bone-white"
          />
        </div>
      ))}
    </div>
  );
};

// ============= MEDIA UPLOADER =============
const MediaUploader = ({ mediaType, mediaUrl, onTypeChange, onUrlChange }) => {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('device', 'desktop');
      formData.append('type', file.type.startsWith('video/') ? 'video' : 'image');

      const res = await axios.post(`${API}/admin/homepage/media/upload`, formData);
      onUrlChange(res.data.url);
      if (file.type.startsWith('video/')) onTypeChange('video');
      toast.success('Media uploaded');
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          onClick={() => onTypeChange('image')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold ${
            mediaType === 'image' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
          }`}
        >
          <ImageIcon className="w-4 h-4" /> Image
        </button>
        <button
          onClick={() => onTypeChange('video')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold ${
            mediaType === 'video' ? 'bg-bone-white text-dheet-black' : 'bg-ash-grey/10 text-ash-grey'
          }`}
        >
          <Video className="w-4 h-4" /> Video
        </button>
      </div>

      {mediaUrl ? (
        <div className="relative aspect-video bg-ash-grey/10 overflow-hidden">
          {mediaType === 'video' ? (
            <video src={mediaUrl} className="w-full h-full object-cover" muted autoPlay loop />
          ) : (
            <img src={mediaUrl} alt="" className="w-full h-full object-cover" />
          )}
          <button
            onClick={() => onUrlChange('')}
            className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label className="block border-2 border-dashed border-ash-grey/30 p-8 text-center cursor-pointer hover:border-bone-white/50 transition-colors">
          {uploading ? (
            <RefreshCw className="w-8 h-8 mx-auto mb-2 text-ash-grey animate-spin" />
          ) : (
            <Upload className="w-8 h-8 mx-auto mb-2 text-ash-grey" />
          )}
          <p className="text-sm text-ash-grey">
            {uploading ? 'Uploading...' : `Click to upload ${mediaType}`}
          </p>
          <input
            type="file"
            onChange={handleUpload}
            className="hidden"
            accept={mediaType === 'video' ? 'video/*' : 'image/*'}
            disabled={uploading}
          />
        </label>
      )}
    </div>
  );
};

// ============= SECTION CARD =============
const SectionCard = ({ section, isActive, onToggle, onEdit, onMoveUp, onMoveDown, isFirst, isLast }) => {
  const def = SECTION_DEFINITIONS[section.id] || {};
  const Icon = def.icon || FileText;

  return (
    <div className={`border p-4 transition-all ${isActive ? 'border-ash-grey/30 bg-ash-grey/5' : 'border-red-500/30 bg-red-500/5 opacity-60'}`}>
      <div className="flex items-center gap-4">
        <div className="flex flex-col gap-1">
          <button onClick={onMoveUp} disabled={isFirst} className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30">
            <ChevronUp className="w-4 h-4" />
          </button>
          <GripVertical className="w-4 h-4 text-ash-grey mx-auto" />
          <button onClick={onMoveDown} disabled={isLast} className="p-1 text-ash-grey hover:text-bone-white disabled:opacity-30">
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        <div className="w-12 h-12 bg-ash-grey/10 flex items-center justify-center">
          <Icon className="w-6 h-6 text-ash-grey" />
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-bold">{def.name || section.id}</h4>
            <span className={`text-[10px] px-2 py-0.5 uppercase font-bold ${isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {isActive ? 'ON' : 'OFF'}
            </span>
          </div>
          <p className="text-xs text-ash-grey mt-1">{def.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggle}
            className={`p-2 ${isActive ? 'text-yellow-400 hover:bg-yellow-500/20' : 'text-green-400 hover:bg-green-500/20'}`}
          >
            {isActive ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
          <button onClick={onEdit} className="px-4 py-2 bg-bone-white text-dheet-black text-xs font-bold uppercase">
            Edit Content
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= SECTION EDITOR MODAL =============
const SectionEditorModal = ({ section, onSave, onClose }) => {
  const [content, setContent] = useState(section.content || {});
  const def = SECTION_DEFINITIONS[section.id] || {};

  const handleSave = () => {
    onSave({ ...section, content });
    onClose();
  };

  const renderEditor = () => {
    switch (def.type) {
      case 'hero':
        return <HeroEditor content={content} onChange={setContent} />;
      case 'products':
        return <ProductsEditor content={content} onChange={setContent} />;
      case 'banner':
        return <BannerEditor content={content} onChange={setContent} />;
      case 'testimonials':
        return <TestimonialsEditor content={content} onChange={setContent} />;
      case 'text':
        return <TextEditor content={content} onChange={setContent} />;
      case 'seo':
        return <SEOEditor content={content} onChange={setContent} />;
      case 'collections':
        return <ProductsEditor content={content} onChange={setContent} />;
      default:
        return <p className="text-ash-grey">No editor available for this section type.</p>;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/30 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-ash-grey/20 flex items-center justify-between">
          <div>
            <h3 className="font-syne font-bold text-lg uppercase">Edit {def.name}</h3>
            <p className="text-xs text-ash-grey mt-1">{def.description}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-ash-grey/20">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {renderEditor()}
        </div>

        <div className="p-4 border-t border-ash-grey/20 flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 text-ash-grey hover:text-bone-white">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 flex items-center justify-center gap-2 bg-bone-white text-dheet-black py-3 font-bold uppercase"
          >
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ============= MAIN COMPONENT =============
const DheetHomepageTemplates = ({ token }) => {
  const [activeVariant, setActiveVariant] = useState('minimal');
  const [sections, setSections] = useState([]);
  const [editingSection, setEditingSection] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initialize sections from variant
  const initializeSections = useCallback((variantId) => {
    const variant = HOMEPAGE_VARIANTS[variantId];
    if (!variant) return;

    const newSections = variant.defaultSections.map((sectionId, idx) => {
      const def = SECTION_DEFINITIONS[sectionId];
      return {
        id: sectionId,
        priority: idx,
        isActive: true,
        content: { ...def.defaultContent }
      };
    });

    setSections(newSections);
    setActiveVariant(variantId);
  }, []);

  // Fetch saved homepage config
  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(`${API}/admin/homepage-template`, { headers }).catch(() => ({ data: null }));
      
      if (res.data && res.data.sections && res.data.sections.length > 0) {
        setSections(res.data.sections);
        setActiveVariant(res.data.variant || 'minimal');
      } else {
        initializeSections('minimal');
      }
    } catch (err) {
      initializeSections('minimal');
    } finally {
      setLoading(false);
    }
  }, [token, initializeSections]);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  // Save config
  const handleSave = async () => {
    setSaving(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.put(`${API}/admin/homepage-template`, {
        variant: activeVariant,
        sections
      }, { headers });
      toast.success('Homepage saved! Changes are live.');
    } catch (err) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  // Switch variant
  const handleVariantChange = (variantId) => {
    if (window.confirm('Switch to this template? Your current section content will be preserved where possible.')) {
      const variant = HOMEPAGE_VARIANTS[variantId];
      const newSections = variant.defaultSections.map((sectionId, idx) => {
        const existing = sections.find(s => s.id === sectionId);
        const def = SECTION_DEFINITIONS[sectionId];
        return existing || {
          id: sectionId,
          priority: idx,
          isActive: true,
          content: { ...def.defaultContent }
        };
      });
      setSections(newSections);
      setActiveVariant(variantId);
    }
  };

  // Toggle section
  const toggleSection = (sectionId) => {
    setSections(prev => prev.map(s => s.id === sectionId ? { ...s, isActive: !s.isActive } : s));
  };

  // Move section
  const moveSection = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= sections.length) return;
    const updated = [...sections];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    updated.forEach((s, i) => s.priority = i);
    setSections(updated);
  };

  // Update section content
  const updateSection = (updatedSection) => {
    setSections(prev => prev.map(s => s.id === updatedSection.id ? updatedSection : s));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-ash-grey" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="homepage-templates">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-2">
            <Home className="w-6 h-6" /> Homepage Templates
          </h2>
          <p className="text-sm text-ash-grey mt-1">
            Pre-designed layouts optimized for The Dheet Club
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 font-bold uppercase hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Publish Changes
        </button>
      </div>

      {/* Template Variants */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.values(HOMEPAGE_VARIANTS).map(variant => {
          const Icon = variant.icon;
          const isActive = activeVariant === variant.id;
          return (
            <button
              key={variant.id}
              onClick={() => handleVariantChange(variant.id)}
              className={`p-6 border text-left transition-all ${
                isActive 
                  ? 'border-bone-white bg-bone-white/5' 
                  : 'border-ash-grey/30 hover:border-ash-grey/50'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 ${variant.color} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                {isActive && (
                  <span className="bg-green-500 text-white px-2 py-1 text-xs font-bold uppercase">
                    Active
                  </span>
                )}
              </div>
              <h3 className="font-bold text-lg mb-1">{variant.name}</h3>
              <p className="text-sm text-ash-grey">{variant.description}</p>
              <p className="text-xs text-ash-grey/60 mt-3">
                {variant.defaultSections.length} sections
              </p>
            </button>
          );
        })}
      </div>

      {/* Sections */}
      <div className="space-y-3">
        <h3 className="font-bold uppercase text-sm text-ash-grey">
          Sections • Drag to reorder • Click to edit content
        </h3>
        {sections.sort((a, b) => a.priority - b.priority).map((section, index) => (
          <SectionCard
            key={section.id}
            section={section}
            isActive={section.isActive}
            onToggle={() => toggleSection(section.id)}
            onEdit={() => setEditingSection(section)}
            onMoveUp={() => moveSection(index, -1)}
            onMoveDown={() => moveSection(index, 1)}
            isFirst={index === 0}
            isLast={index === sections.length - 1}
          />
        ))}
      </div>

      {/* Quick Tips */}
      <div className="bg-blue-500/10 border border-blue-500/30 p-4 mt-6">
        <h4 className="font-bold text-blue-400 mb-2">💡 Quick Tips</h4>
        <ul className="text-sm text-blue-300 space-y-1">
          <li>• Upload high-quality images (1920×1080 recommended for banners)</li>
          <li>• Keep headlines short and punchy for mobile readability</li>
          <li>• SEO content helps your homepage rank on Google</li>
          <li>• Toggle sections OFF to hide them without deleting content</li>
        </ul>
      </div>

      {/* Editor Modal */}
      {editingSection && (
        <SectionEditorModal
          section={editingSection}
          onSave={updateSection}
          onClose={() => setEditingSection(null)}
        />
      )}
    </div>
  );
};

export default DheetHomepageTemplates;
