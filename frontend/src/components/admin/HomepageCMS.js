import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ChevronUp, ChevronDown, Eye, EyeOff, Settings, Trash2, Plus, Save, 
  RotateCcw, Image, Type, Layout, Monitor, Tablet, Smartphone, 
  Link as LinkIcon, Palette, GripVertical, History, Check, X
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Section type options
const SECTION_TYPES = [
  { value: 'hero_banner', label: 'Hero Banner', icon: '🎯' },
  { value: 'product_grid', label: 'Product Grid', icon: '📦' },
  { value: 'text_statement', label: 'Text Statement', icon: '💬' },
  { value: 'cta_banner', label: 'CTA Banner', icon: '🚀' },
  { value: 'collection_highlight', label: 'Collection Highlight', icon: '⭐' },
  { value: 'image_banner', label: 'Image Banner', icon: '🖼️' }
];

const FONT_FAMILIES = ['Syne', 'Manrope', 'Inter', 'Roboto', 'Playfair Display', 'Montserrat'];
const FONT_WEIGHTS = ['300', '400', '500', '600', '700', '800', '900'];
const ALIGNMENTS = ['left', 'center', 'right'];
const BUTTON_STYLES = ['filled', 'outline', 'text'];
const BACKGROUND_TYPES = ['solid', 'gradient', 'image', 'video'];

// Default brand colors
const BRAND_COLORS = {
  'dheet-black': '#0E0E0E',
  'bone-white': '#EDE9E2',
  'ash-grey': '#7A7A7A',
  'sand-beige': '#CFC6B8'
};

const HomepageCMS = () => {
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState(null);
  const [versions, setVersions] = useState([]);
  const [showVersions, setShowVersions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [activeTab, setActiveTab] = useState('content');

  useEffect(() => {
    fetchSections();
    fetchVersions();
  }, []);

  const fetchSections = async () => {
    try {
      const response = await axios.get(`${API}/admin/homepage-sections`);
      setSections(response.data);
    } catch (error) {
      console.error('Failed to fetch sections:', error);
      toast.error('Failed to load homepage sections');
    } finally {
      setLoading(false);
    }
  };

  const fetchVersions = async () => {
    try {
      const response = await axios.get(`${API}/admin/homepage-versions`);
      setVersions(response.data);
    } catch (error) {
      console.error('Failed to fetch versions:', error);
    }
  };

  const saveSection = async (section) => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/homepage-sections/${section.id}`, section);
      toast.success('Section saved');
      fetchSections();
    } catch (error) {
      toast.error('Failed to save section');
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = async (sectionId, enabled) => {
    const section = sections.find(s => s.id === sectionId);
    if (section) {
      await saveSection({ ...section, enabled });
    }
  };

  const moveSection = async (sectionId, direction) => {
    const idx = sections.findIndex(s => s.id === sectionId);
    if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === sections.length - 1)) return;
    
    const newSections = [...sections];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    [newSections[idx], newSections[swapIdx]] = [newSections[swapIdx], newSections[idx]];
    
    const sectionIds = newSections.map(s => s.id);
    try {
      await axios.put(`${API}/admin/homepage-sections-reorder`, { section_ids: sectionIds });
      setSections(newSections);
      toast.success('Order updated');
    } catch (error) {
      toast.error('Failed to reorder');
    }
  };

  const deleteSection = async (sectionId) => {
    if (!window.confirm('Delete this section? This cannot be undone.')) return;
    try {
      await axios.delete(`${API}/admin/homepage-sections/${sectionId}`);
      setSections(sections.filter(s => s.id !== sectionId));
      setSelectedSection(null);
      toast.success('Section deleted');
    } catch (error) {
      toast.error('Failed to delete section');
    }
  };

  const addSection = async (type) => {
    const typeInfo = SECTION_TYPES.find(t => t.value === type);
    const newSection = {
      type,
      name: typeInfo?.label || 'New Section',
      enabled: true,
      settings: {
        background_type: 'solid',
        background_color: '#EDE9E2',
        padding_desktop: '80px 32px',
        padding_tablet: '60px 24px',
        padding_mobile: '40px 16px'
      },
      content: {
        heading: 'New Section',
        heading_font_family: 'Syne',
        heading_font_size_desktop: 48,
        heading_font_size_tablet: 36,
        heading_font_size_mobile: 28,
        heading_font_weight: '700',
        heading_color: '#0E0E0E',
        heading_alignment: 'center'
      },
      button: {
        enabled: false
      }
    };
    
    try {
      const response = await axios.post(`${API}/admin/homepage-sections`, newSection);
      toast.success('Section created');
      fetchSections();
    } catch (error) {
      toast.error('Failed to create section');
    }
  };

  const saveVersion = async () => {
    try {
      await axios.post(`${API}/admin/homepage-versions`);
      toast.success('Version saved');
      fetchVersions();
    } catch (error) {
      toast.error('Failed to save version');
    }
  };

  const restoreVersion = async (versionId) => {
    if (!window.confirm('Restore this version? Current changes will be saved first.')) return;
    try {
      await axios.post(`${API}/admin/homepage-versions/${versionId}/restore`);
      toast.success('Version restored');
      fetchSections();
      fetchVersions();
    } catch (error) {
      toast.error('Failed to restore version');
    }
  };

  const updateSelectedSection = useCallback((path, value) => {
    if (!selectedSection) return;
    
    const updated = { ...selectedSection };
    const keys = path.split('.');
    let current = updated;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
    
    setSelectedSection(updated);
  }, [selectedSection]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-bone-white"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="homepage-cms">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase">Homepage Manager</h2>
          <p className="text-sm text-ash-grey mt-1">Drag sections to reorder, click to edit</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowVersions(!showVersions)}
            className="flex items-center gap-2 bg-ash-grey/20 px-4 py-2 text-sm hover:bg-ash-grey/30 transition-colors"
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">Versions</span>
          </button>
          <button
            onClick={saveVersion}
            className="flex items-center gap-2 bg-blue-600/20 text-blue-400 px-4 py-2 text-sm hover:bg-blue-600/30 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline">Save Version</span>
          </button>
        </div>
      </div>

      {/* Version History Panel */}
      {showVersions && (
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-4">
          <h3 className="font-bold text-sm uppercase mb-3">Version History (Last 10)</h3>
          {versions.length === 0 ? (
            <p className="text-sm text-ash-grey">No saved versions yet</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {versions.map((version) => (
                <div key={version.id} className="flex items-center justify-between bg-ash-grey/5 p-3 text-sm">
                  <div>
                    <span className="font-mono text-xs">{version.id}</span>
                    <span className="text-ash-grey ml-3">{new Date(version.created_at).toLocaleString()}</span>
                  </div>
                  <button
                    onClick={() => restoreVersion(version.id)}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sections List */}
        <div className="lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm uppercase">Sections</h3>
            <div className="relative group">
              <button className="flex items-center gap-1 text-xs bg-bone-white/10 px-3 py-1.5 hover:bg-bone-white/20">
                <Plus className="w-3 h-3" /> Add
              </button>
              <div className="absolute right-0 top-full mt-1 bg-dheet-black border border-ash-grey/30 shadow-xl z-10 hidden group-hover:block min-w-[180px]">
                {SECTION_TYPES.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => addSection(type.value)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-ash-grey/20 flex items-center gap-2"
                  >
                    <span>{type.icon}</span> {type.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {sections.map((section, idx) => (
            <div
              key={section.id}
              className={`border p-3 cursor-pointer transition-all ${
                selectedSection?.id === section.id 
                  ? 'border-bone-white bg-bone-white/10' 
                  : 'border-ash-grey/20 hover:border-ash-grey/40'
              } ${!section.enabled ? 'opacity-50' : ''}`}
              onClick={() => setSelectedSection(section)}
            >
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-0.5">
                  <button
                    onClick={(e) => { e.stopPropagation(); moveSection(section.id, 'up'); }}
                    disabled={idx === 0}
                    className="p-0.5 hover:bg-ash-grey/20 disabled:opacity-30"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); moveSection(section.id, 'down'); }}
                    disabled={idx === sections.length - 1}
                    className="p-0.5 hover:bg-ash-grey/20 disabled:opacity-30"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{SECTION_TYPES.find(t => t.value === section.type)?.icon || '📄'}</span>
                    <span className="font-medium text-sm truncate">{section.name}</span>
                  </div>
                  <span className="text-xs text-ash-grey">{section.type}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleSection(section.id, !section.enabled); }}
                    className={`p-1.5 rounded ${section.enabled ? 'text-green-400' : 'text-ash-grey'}`}
                    title={section.enabled ? 'Enabled' : 'Disabled'}
                  >
                    {section.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteSection(section.id); }}
                    className="p-1.5 text-red-400 hover:text-red-300"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Section Editor */}
        <div className="lg:col-span-2">
          {selectedSection ? (
            <SectionEditor
              section={selectedSection}
              onUpdate={updateSelectedSection}
              onSave={() => saveSection(selectedSection)}
              saving={saving}
              previewDevice={previewDevice}
              setPreviewDevice={setPreviewDevice}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          ) : (
            <div className="border border-dashed border-ash-grey/30 rounded-lg flex items-center justify-center h-96 text-ash-grey">
              <div className="text-center">
                <Layout className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Select a section to edit</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Section Editor Component
const SectionEditor = ({ section, onUpdate, onSave, saving, previewDevice, setPreviewDevice, activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'content', label: 'Content', icon: Type },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'button', label: 'Button/CTA', icon: LinkIcon },
    { id: 'responsive', label: 'Responsive', icon: Monitor }
  ];

  return (
    <div className="border border-ash-grey/20 bg-ash-grey/5">
      {/* Editor Header */}
      <div className="border-b border-ash-grey/20 p-4 flex items-center justify-between">
        <div>
          <input
            type="text"
            value={section.name}
            onChange={(e) => onUpdate('name', e.target.value)}
            className="bg-transparent font-bold text-lg border-b border-transparent hover:border-ash-grey/30 focus:border-bone-white outline-none"
          />
          <span className="text-xs text-ash-grey ml-3">{section.type}</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Device Preview Toggle */}
          <div className="flex border border-ash-grey/30">
            {[
              { id: 'desktop', icon: Monitor },
              { id: 'tablet', icon: Tablet },
              { id: 'mobile', icon: Smartphone }
            ].map(({ id, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setPreviewDevice(id)}
                className={`p-2 ${previewDevice === id ? 'bg-bone-white/20' : 'hover:bg-ash-grey/20'}`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <button
            onClick={onSave}
            disabled={saving}
            className="bg-bone-white text-dheet-black px-4 py-2 text-sm font-bold uppercase hover:bg-sand-beige disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-ash-grey/20">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm ${
              activeTab === id 
                ? 'border-b-2 border-bone-white text-bone-white' 
                : 'text-ash-grey hover:text-bone-white'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-6 max-h-[60vh] overflow-y-auto">
        {activeTab === 'content' && (
          <ContentTab section={section} onUpdate={onUpdate} device={previewDevice} />
        )}
        {activeTab === 'settings' && (
          <SettingsTab section={section} onUpdate={onUpdate} device={previewDevice} />
        )}
        {activeTab === 'button' && (
          <ButtonTab section={section} onUpdate={onUpdate} />
        )}
        {activeTab === 'responsive' && (
          <ResponsiveTab section={section} onUpdate={onUpdate} />
        )}
      </div>

      {/* Live Preview */}
      <div className="border-t border-ash-grey/20 p-4">
        <p className="text-xs text-ash-grey uppercase mb-3">Live Preview ({previewDevice})</p>
        <SectionPreview section={section} device={previewDevice} />
      </div>
    </div>
  );
};

// Content Tab
const ContentTab = ({ section, onUpdate, device }) => {
  const content = section.content || {};
  
  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="space-y-4">
        <h4 className="font-bold text-sm uppercase text-ash-grey">Heading</h4>
        <textarea
          value={content.heading || ''}
          onChange={(e) => onUpdate('content.heading', e.target.value)}
          placeholder="Enter heading text..."
          rows={2}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm resize-none"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Font</label>
            <select
              value={content.heading_font_family || 'Syne'}
              onChange={(e) => onUpdate('content.heading_font_family', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            >
              {FONT_FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Weight</label>
            <select
              value={content.heading_font_weight || '700'}
              onChange={(e) => onUpdate('content.heading_font_weight', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            >
              {FONT_WEIGHTS.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Size ({device})</label>
            <input
              type="number"
              value={content[`heading_font_size_${device}`] || 48}
              onChange={(e) => onUpdate(`content.heading_font_size_${device}`, parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Alignment</label>
            <select
              value={content.heading_alignment || 'center'}
              onChange={(e) => onUpdate('content.heading_alignment', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            >
              {ALIGNMENTS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Color</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={content.heading_color || '#0E0E0E'}
                onChange={(e) => onUpdate('content.heading_color', e.target.value)}
                className="w-10 h-10 cursor-pointer"
              />
              <input
                type="text"
                value={content.heading_color || '#0E0E0E'}
                onChange={(e) => onUpdate('content.heading_color', e.target.value)}
                className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Letter Spacing</label>
            <input
              type="text"
              value={content.heading_letter_spacing || '0'}
              onChange={(e) => onUpdate('content.heading_letter_spacing', e.target.value)}
              placeholder="e.g., -0.02em"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Line Height</label>
            <input
              type="text"
              value={content.heading_line_height || '1'}
              onChange={(e) => onUpdate('content.heading_line_height', e.target.value)}
              placeholder="e.g., 0.95"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Subheading */}
      <div className="space-y-4 border-t border-ash-grey/20 pt-6">
        <h4 className="font-bold text-sm uppercase text-ash-grey">Subheading</h4>
        <textarea
          value={content.subheading || ''}
          onChange={(e) => onUpdate('content.subheading', e.target.value)}
          placeholder="Enter subheading text..."
          rows={2}
          className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm resize-none"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Font</label>
            <select
              value={content.subheading_font_family || 'Manrope'}
              onChange={(e) => onUpdate('content.subheading_font_family', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            >
              {FONT_FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Weight</label>
            <select
              value={content.subheading_font_weight || '400'}
              onChange={(e) => onUpdate('content.subheading_font_weight', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            >
              {FONT_WEIGHTS.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Size ({device})</label>
            <input
              type="number"
              value={content[`subheading_font_size_${device}`] || 18}
              onChange={(e) => onUpdate(`content.subheading_font_size_${device}`, parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Alignment</label>
            <select
              value={content.subheading_alignment || 'center'}
              onChange={(e) => onUpdate('content.subheading_alignment', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            >
              {ALIGNMENTS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Color</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={content.subheading_color || '#7A7A7A'}
                onChange={(e) => onUpdate('content.subheading_color', e.target.value)}
                className="w-10 h-10 cursor-pointer"
              />
              <input
                type="text"
                value={content.subheading_color || '#7A7A7A'}
                onChange={(e) => onUpdate('content.subheading_color', e.target.value)}
                className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Letter Spacing</label>
            <input
              type="text"
              value={content.subheading_letter_spacing || '0.2em'}
              onChange={(e) => onUpdate('content.subheading_letter_spacing', e.target.value)}
              placeholder="e.g., 0.2em"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Product Grid Specific */}
      {section.type === 'product_grid' && (
        <div className="space-y-4 border-t border-ash-grey/20 pt-6">
          <h4 className="font-bold text-sm uppercase text-ash-grey">Product Settings</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Product Source</label>
              <select
                value={content.product_source || 'featured'}
                onChange={(e) => onUpdate('content.product_source', e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              >
                <option value="featured">Featured</option>
                <option value="bestseller">Bestseller</option>
                <option value="new">New Arrivals</option>
                <option value="sale">On Sale</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Product Limit</label>
              <input
                type="number"
                value={content.product_limit || 3}
                onChange={(e) => onUpdate('content.product_limit', parseInt(e.target.value))}
                min={1}
                max={12}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Columns ({device})</label>
              <select
                value={content[`columns_${device}`] || 3}
                onChange={(e) => onUpdate(`content.columns_${device}`, parseInt(e.target.value))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              >
                {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Settings Tab
const SettingsTab = ({ section, onUpdate, device }) => {
  const settings = section.settings || {};
  
  return (
    <div className="space-y-6">
      {/* Background */}
      <div className="space-y-4">
        <h4 className="font-bold text-sm uppercase text-ash-grey">Background</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {BACKGROUND_TYPES.map(type => (
            <button
              key={type}
              onClick={() => onUpdate('settings.background_type', type)}
              className={`p-3 border text-sm capitalize ${
                settings.background_type === type 
                  ? 'border-bone-white bg-bone-white/10' 
                  : 'border-ash-grey/30 hover:border-ash-grey/50'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {settings.background_type === 'solid' && (
          <div>
            <label className="block text-xs text-ash-grey mb-1">Background Color</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={settings.background_color || '#EDE9E2'}
                onChange={(e) => onUpdate('settings.background_color', e.target.value)}
                className="w-10 h-10 cursor-pointer"
              />
              <input
                type="text"
                value={settings.background_color || '#EDE9E2'}
                onChange={(e) => onUpdate('settings.background_color', e.target.value)}
                className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
              />
            </div>
            {/* Quick Color Buttons */}
            <div className="flex gap-2 mt-2">
              {Object.entries(BRAND_COLORS).map(([name, color]) => (
                <button
                  key={name}
                  onClick={() => onUpdate('settings.background_color', color)}
                  className="w-8 h-8 border border-ash-grey/30 hover:scale-110 transition-transform"
                  style={{ backgroundColor: color }}
                  title={name}
                />
              ))}
            </div>
          </div>
        )}

        {settings.background_type === 'gradient' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Start Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.gradient_start || '#0E0E0E'}
                  onChange={(e) => onUpdate('settings.gradient_start', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.gradient_start || '#0E0E0E'}
                  onChange={(e) => onUpdate('settings.gradient_start', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">End Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.gradient_end || '#1a1a1a'}
                  onChange={(e) => onUpdate('settings.gradient_end', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.gradient_end || '#1a1a1a'}
                  onChange={(e) => onUpdate('settings.gradient_end', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-ash-grey mb-1">Direction</label>
              <select
                value={settings.gradient_direction || 'to bottom'}
                onChange={(e) => onUpdate('settings.gradient_direction', e.target.value)}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              >
                <option value="to bottom">Top to Bottom</option>
                <option value="to top">Bottom to Top</option>
                <option value="to right">Left to Right</option>
                <option value="to left">Right to Left</option>
                <option value="to bottom right">Diagonal ↘</option>
                <option value="to bottom left">Diagonal ↙</option>
              </select>
            </div>
          </div>
        )}

        {(settings.background_type === 'image' || settings.background_type === 'video') && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">
                {settings.background_type === 'video' ? 'Video URL' : 'Image URL'}
              </label>
              <input
                type="text"
                value={settings.background_type === 'video' ? settings.video_url : settings.image_url}
                onChange={(e) => onUpdate(settings.background_type === 'video' ? 'settings.video_url' : 'settings.image_url', e.target.value)}
                placeholder={`Enter ${settings.background_type} URL...`}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Mobile Image URL (Optional)</label>
              <input
                type="text"
                value={settings.mobile_image_url || ''}
                onChange={(e) => onUpdate('settings.mobile_image_url', e.target.value)}
                placeholder="Different image for mobile..."
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-ash-grey mb-1">Overlay Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={settings.overlay_color || '#000000'}
                    onChange={(e) => onUpdate('settings.overlay_color', e.target.value)}
                    className="w-10 h-10 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.overlay_color || '#000000'}
                    onChange={(e) => onUpdate('settings.overlay_color', e.target.value)}
                    className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-ash-grey mb-1">Overlay Opacity (%)</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.overlay_opacity || 20}
                  onChange={(e) => onUpdate('settings.overlay_opacity', parseInt(e.target.value))}
                  className="w-full"
                />
                <span className="text-xs text-ash-grey">{settings.overlay_opacity || 20}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Height */}
      {(section.type === 'hero_banner' || section.type === 'cta_banner' || section.type === 'image_banner') && (
        <div className="space-y-4 border-t border-ash-grey/20 pt-6">
          <h4 className="font-bold text-sm uppercase text-ash-grey">Height (vh)</h4>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Desktop</label>
              <input
                type="number"
                value={settings.height_desktop || 80}
                onChange={(e) => onUpdate('settings.height_desktop', parseInt(e.target.value))}
                min={20}
                max={100}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Tablet</label>
              <input
                type="number"
                value={settings.height_tablet || 70}
                onChange={(e) => onUpdate('settings.height_tablet', parseInt(e.target.value))}
                min={20}
                max={100}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Mobile</label>
              <input
                type="number"
                value={settings.height_mobile || 60}
                onChange={(e) => onUpdate('settings.height_mobile', parseInt(e.target.value))}
                min={20}
                max={100}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Padding */}
      <div className="space-y-4 border-t border-ash-grey/20 pt-6">
        <h4 className="font-bold text-sm uppercase text-ash-grey">Padding</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Desktop</label>
            <input
              type="text"
              value={settings.padding_desktop || '80px 32px'}
              onChange={(e) => onUpdate('settings.padding_desktop', e.target.value)}
              placeholder="e.g., 80px 32px"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Tablet</label>
            <input
              type="text"
              value={settings.padding_tablet || '60px 24px'}
              onChange={(e) => onUpdate('settings.padding_tablet', e.target.value)}
              placeholder="e.g., 60px 24px"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Mobile</label>
            <input
              type="text"
              value={settings.padding_mobile || '40px 16px'}
              onChange={(e) => onUpdate('settings.padding_mobile', e.target.value)}
              placeholder="e.g., 40px 16px"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Button Tab
const ButtonTab = ({ section, onUpdate }) => {
  const button = section.button || {};
  
  return (
    <div className="space-y-6">
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={button.enabled}
          onChange={(e) => onUpdate('button.enabled', e.target.checked)}
          className="w-5 h-5 accent-bone-white"
        />
        <span className="font-medium">Enable Button/CTA</span>
      </label>

      {button.enabled && (
        <>
          {/* Button Text & Link */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Button Text</label>
              <input
                type="text"
                value={button.text || ''}
                onChange={(e) => onUpdate('button.text', e.target.value)}
                placeholder="e.g., Shop Now"
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Link URL</label>
              <input
                type="text"
                value={button.link || ''}
                onChange={(e) => onUpdate('button.link', e.target.value)}
                placeholder="/shop or https://..."
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm"
              />
            </div>
          </div>

          {/* Button Style */}
          <div>
            <label className="block text-xs text-ash-grey mb-2">Button Style</label>
            <div className="flex gap-3">
              {BUTTON_STYLES.map(style => (
                <button
                  key={style}
                  onClick={() => onUpdate('button.style', style)}
                  className={`px-4 py-2 text-sm capitalize border ${
                    button.style === style 
                      ? 'border-bone-white bg-bone-white/10' 
                      : 'border-ash-grey/30 hover:border-ash-grey/50'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Background</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={button.bg_color || '#EDE9E2'}
                  onChange={(e) => onUpdate('button.bg_color', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={button.bg_color || '#EDE9E2'}
                  onChange={(e) => onUpdate('button.bg_color', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Text Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={button.text_color || '#0E0E0E'}
                  onChange={(e) => onUpdate('button.text_color', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={button.text_color || '#0E0E0E'}
                  onChange={(e) => onUpdate('button.text_color', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Border Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={button.border_color || '#EDE9E2'}
                  onChange={(e) => onUpdate('button.border_color', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={button.border_color || '#EDE9E2'}
                  onChange={(e) => onUpdate('button.border_color', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Hover Colors */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Hover Background</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={button.hover_bg_color || '#CFC6B8'}
                  onChange={(e) => onUpdate('button.hover_bg_color', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={button.hover_bg_color || '#CFC6B8'}
                  onChange={(e) => onUpdate('button.hover_bg_color', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Hover Text Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={button.hover_text_color || '#0E0E0E'}
                  onChange={(e) => onUpdate('button.hover_text_color', e.target.value)}
                  className="w-10 h-10 cursor-pointer"
                />
                <input
                  type="text"
                  value={button.hover_text_color || '#0E0E0E'}
                  onChange={(e) => onUpdate('button.hover_text_color', e.target.value)}
                  className="flex-1 bg-ash-grey/10 border border-ash-grey/20 px-2 py-1 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Size & Radius */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-ash-grey mb-1">Padding X (px)</label>
              <input
                type="number"
                value={button.padding_x || 48}
                onChange={(e) => onUpdate('button.padding_x', parseInt(e.target.value))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Padding Y (px)</label>
              <input
                type="number"
                value={button.padding_y || 20}
                onChange={(e) => onUpdate('button.padding_y', parseInt(e.target.value))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Border Radius</label>
              <input
                type="number"
                value={button.border_radius || 0}
                onChange={(e) => onUpdate('button.border_radius', parseInt(e.target.value))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey mb-1">Font Size</label>
              <input
                type="number"
                value={button.font_size || 14}
                onChange={(e) => onUpdate('button.font_size', parseInt(e.target.value))}
                className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Device Visibility */}
          <div className="border-t border-ash-grey/20 pt-4">
            <label className="block text-xs text-ash-grey mb-3">Show on Devices</label>
            <div className="flex gap-4">
              {['desktop', 'tablet', 'mobile'].map(device => (
                <label key={device} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={button[`show_${device}`] !== false}
                    onChange={(e) => onUpdate(`button.show_${device}`, e.target.checked)}
                    className="w-4 h-4 accent-bone-white"
                  />
                  <span className="text-sm capitalize">{device}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Button Preview */}
          <div className="border-t border-ash-grey/20 pt-4">
            <label className="block text-xs text-ash-grey mb-3">Preview</label>
            <div className="flex justify-center p-6 bg-ash-grey/20">
              <button
                className="transition-all duration-300 uppercase tracking-widest font-bold"
                style={{
                  backgroundColor: button.style === 'outline' || button.style === 'text' ? 'transparent' : button.bg_color,
                  color: button.text_color,
                  border: button.style === 'text' ? 'none' : `2px solid ${button.border_color}`,
                  padding: `${button.padding_y || 20}px ${button.padding_x || 48}px`,
                  borderRadius: `${button.border_radius || 0}px`,
                  fontSize: `${button.font_size || 14}px`
                }}
              >
                {button.text || 'Button Text'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// Responsive Tab
const ResponsiveTab = ({ section, onUpdate }) => {
  const settings = section.settings || {};
  const content = section.content || {};
  
  return (
    <div className="space-y-6">
      <p className="text-sm text-ash-grey">
        Configure how this section appears on different screen sizes.
      </p>

      {/* Desktop Settings */}
      <div className="border border-ash-grey/20 p-4">
        <div className="flex items-center gap-2 mb-4">
          <Monitor className="w-5 h-5" />
          <h4 className="font-bold text-sm uppercase">Desktop (1024px+)</h4>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Heading Size</label>
            <input
              type="number"
              value={content.heading_font_size_desktop || 48}
              onChange={(e) => onUpdate('content.heading_font_size_desktop', parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Subheading Size</label>
            <input
              type="number"
              value={content.subheading_font_size_desktop || 18}
              onChange={(e) => onUpdate('content.subheading_font_size_desktop', parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-ash-grey mb-1">Padding</label>
            <input
              type="text"
              value={settings.padding_desktop || '80px 32px'}
              onChange={(e) => onUpdate('settings.padding_desktop', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Tablet Settings */}
      <div className="border border-ash-grey/20 p-4">
        <div className="flex items-center gap-2 mb-4">
          <Tablet className="w-5 h-5" />
          <h4 className="font-bold text-sm uppercase">Tablet (768px - 1023px)</h4>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Heading Size</label>
            <input
              type="number"
              value={content.heading_font_size_tablet || 36}
              onChange={(e) => onUpdate('content.heading_font_size_tablet', parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Subheading Size</label>
            <input
              type="number"
              value={content.subheading_font_size_tablet || 16}
              onChange={(e) => onUpdate('content.subheading_font_size_tablet', parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-ash-grey mb-1">Padding</label>
            <input
              type="text"
              value={settings.padding_tablet || '60px 24px'}
              onChange={(e) => onUpdate('settings.padding_tablet', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Mobile Settings */}
      <div className="border border-ash-grey/20 p-4">
        <div className="flex items-center gap-2 mb-4">
          <Smartphone className="w-5 h-5" />
          <h4 className="font-bold text-sm uppercase">Mobile (&lt;768px)</h4>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-ash-grey mb-1">Heading Size</label>
            <input
              type="number"
              value={content.heading_font_size_mobile || 28}
              onChange={(e) => onUpdate('content.heading_font_size_mobile', parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-ash-grey mb-1">Subheading Size</label>
            <input
              type="number"
              value={content.subheading_font_size_mobile || 14}
              onChange={(e) => onUpdate('content.subheading_font_size_mobile', parseInt(e.target.value))}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-ash-grey mb-1">Padding</label>
            <input
              type="text"
              value={settings.padding_mobile || '40px 16px'}
              onChange={(e) => onUpdate('settings.padding_mobile', e.target.value)}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Section Preview Component
const SectionPreview = ({ section, device }) => {
  const settings = section.settings || {};
  const content = section.content || {};
  const button = section.button || {};

  const getBackground = () => {
    if (settings.background_type === 'gradient') {
      return `linear-gradient(${settings.gradient_direction || 'to bottom'}, ${settings.gradient_start || '#0E0E0E'}, ${settings.gradient_end || '#1a1a1a'})`;
    }
    if (settings.background_type === 'image' && settings.image_url) {
      return `url(${device === 'mobile' && settings.mobile_image_url ? settings.mobile_image_url : settings.image_url})`;
    }
    return settings.background_color || '#EDE9E2';
  };

  const fontSize = content[`heading_font_size_${device}`] || 48;
  const subFontSize = content[`subheading_font_size_${device}`] || 18;
  const padding = settings[`padding_${device}`] || '40px 20px';

  return (
    <div 
      className="relative overflow-hidden transition-all"
      style={{
        background: getBackground(),
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        padding,
        minHeight: '200px'
      }}
    >
      {/* Overlay */}
      {settings.background_type === 'image' && (
        <div 
          className="absolute inset-0"
          style={{
            backgroundColor: settings.overlay_color || '#000',
            opacity: (settings.overlay_opacity || 0) / 100
          }}
        />
      )}

      <div className="relative z-10 text-center">
        {content.heading && (
          <h3
            style={{
              fontFamily: content.heading_font_family || 'Syne',
              fontSize: `${Math.min(fontSize, 32)}px`,
              fontWeight: content.heading_font_weight || '700',
              color: content.heading_color || '#0E0E0E',
              textAlign: content.heading_alignment || 'center',
              letterSpacing: content.heading_letter_spacing || '0',
              lineHeight: content.heading_line_height || '1',
              whiteSpace: 'pre-line'
            }}
          >
            {content.heading}
          </h3>
        )}
        
        {content.subheading && (
          <p
            className="mt-2"
            style={{
              fontFamily: content.subheading_font_family || 'Manrope',
              fontSize: `${Math.min(subFontSize, 14)}px`,
              fontWeight: content.subheading_font_weight || '400',
              color: content.subheading_color || '#7A7A7A',
              textAlign: content.subheading_alignment || 'center',
              letterSpacing: content.subheading_letter_spacing || '0',
              whiteSpace: 'pre-line'
            }}
          >
            {content.subheading}
          </p>
        )}

        {button.enabled && button.text && (
          <button
            className="mt-4 uppercase tracking-widest transition-all"
            style={{
              backgroundColor: button.style === 'outline' || button.style === 'text' ? 'transparent' : button.bg_color,
              color: button.text_color,
              border: button.style === 'text' ? 'none' : `2px solid ${button.border_color}`,
              padding: `${Math.min(button.padding_y || 20, 12)}px ${Math.min(button.padding_x || 48, 24)}px`,
              borderRadius: `${button.border_radius || 0}px`,
              fontSize: `${Math.min(button.font_size || 14, 12)}px`,
              fontWeight: button.font_weight || '700'
            }}
          >
            {button.text}
          </button>
        )}
      </div>
    </div>
  );
};

export default HomepageCMS;
