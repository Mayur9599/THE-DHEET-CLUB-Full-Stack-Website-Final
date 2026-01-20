import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Type, Save, RotateCcw, Monitor, Tablet, Smartphone, 
  ChevronDown, ChevronUp, Upload, Trash2, Check, Eye
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Section labels for UI
const SECTION_LABELS = {
  headings: 'Headings (H1-H6)',
  body: 'Body Text',
  buttons: 'Buttons & CTAs',
  navigation: 'Navigation Menu',
  product_title: 'Product Titles',
  product_price: 'Product Prices',
  announcement: 'Announcement Bar',
  banner: 'Banner/Hero Text',
  footer: 'Footer Text'
};

const FONT_WEIGHTS = [
  { value: '300', label: 'Light' },
  { value: '400', label: 'Regular' },
  { value: '500', label: 'Medium' },
  { value: '600', label: 'Semi Bold' },
  { value: '700', label: 'Bold' },
  { value: '800', label: 'Extra Bold' }
];

const TEXT_TRANSFORMS = [
  { value: 'none', label: 'None' },
  { value: 'uppercase', label: 'UPPERCASE' },
  { value: 'lowercase', label: 'lowercase' },
  { value: 'capitalize', label: 'Capitalize' }
];

const TypographyPanel = () => {
  const [settings, setSettings] = useState(null);
  const [fontLibrary, setFontLibrary] = useState({});
  const [presets, setPresets] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeDevice, setActiveDevice] = useState('desktop');
  const [expandedSection, setExpandedSection] = useState('headings');
  const [previewText, setPreviewText] = useState('The quick brown fox jumps over the lazy dog');
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [settingsRes, libraryRes, presetsRes] = await Promise.all([
        axios.get(`${API}/admin/typography`),
        axios.get(`${API}/admin/font-library`),
        axios.get(`${API}/admin/font-presets`)
      ]);
      setSettings(settingsRes.data);
      setFontLibrary(libraryRes.data);
      setPresets(presetsRes.data);
    } catch (error) {
      console.error('Failed to fetch typography data:', error);
      toast.error('Failed to load typography settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/admin/typography`, settings);
      toast.success('Typography settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all typography settings to defaults?')) return;
    try {
      const response = await axios.get(`${API}/admin/typography`);
      // Force default by deleting and re-fetching
      await axios.put(`${API}/admin/typography`, { type: 'typography' });
      fetchData();
      toast.success('Typography reset to defaults');
    } catch (error) {
      toast.error('Failed to reset');
    }
  };

  const applyPreset = (presetKey) => {
    const preset = presets[presetKey];
    if (!preset) return;

    setSettings(prev => ({
      ...prev,
      active_preset: presetKey,
      primary_font: preset.primary_font,
      secondary_font: preset.secondary_font,
      sections: {
        ...prev.sections,
        headings: { ...prev.sections.headings, ...preset.headings },
        body: { ...prev.sections.body, ...preset.body },
        buttons: { ...prev.sections.buttons, ...preset.buttons }
      }
    }));
    toast.success(`Applied "${preset.name}" preset`);
  };

  const updateSection = (sectionKey, field, value) => {
    setSettings(prev => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sectionKey]: {
          ...prev.sections[sectionKey],
          [field]: value
        }
      }
    }));
  };

  const getAllFonts = useCallback(() => {
    const fonts = [];
    Object.values(fontLibrary).forEach(category => {
      if (Array.isArray(category)) {
        fonts.push(...category);
      }
    });
    return fonts;
  }, [fontLibrary]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-bone-white"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="typography-panel">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-syne font-bold text-xl md:text-2xl uppercase flex items-center gap-3">
            <Type className="w-6 h-6" />
            Typography Control
          </h2>
          <p className="text-sm text-ash-grey mt-1">Manage fonts and text styling across the website</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-sm border border-ash-grey/30 hover:bg-ash-grey/10"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 text-sm bg-bone-white text-dheet-black font-bold hover:bg-sand-beige disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Font Presets */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <h3 className="font-bold text-sm uppercase text-ash-grey mb-4">Quick Presets</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {Object.entries(presets).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => applyPreset(key)}
              className={`p-4 border text-left transition-all ${
                settings?.active_preset === key 
                  ? 'border-bone-white bg-bone-white/10' 
                  : 'border-ash-grey/30 hover:border-ash-grey/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm">{preset.name}</span>
                {settings?.active_preset === key && <Check className="w-4 h-4 text-green-400" />}
              </div>
              <p className="text-xs text-ash-grey">{preset.primary_font}</p>
              <p className="text-xs text-ash-grey">{preset.secondary_font}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Primary & Secondary Font Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
          <h3 className="font-bold text-sm uppercase text-ash-grey mb-4">Primary Font (Headings)</h3>
          <select
            value={settings?.primary_font || 'Syne'}
            onChange={(e) => setSettings({ ...settings, primary_font: e.target.value })}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm mb-4"
          >
            {Object.entries(fontLibrary).map(([category, fonts]) => (
              <optgroup key={category} label={category.charAt(0).toUpperCase() + category.slice(1)}>
                {Array.isArray(fonts) && fonts.map(font => (
                  <option key={font.family} value={font.family}>{font.family}</option>
                ))}
              </optgroup>
            ))}
          </select>
          {/* Preview */}
          <div 
            className="p-4 bg-bone-white/5 border border-ash-grey/20"
            style={{ fontFamily: settings?.primary_font || 'Syne' }}
          >
            <p className="text-2xl font-bold uppercase">Primary Font Preview</p>
            <p className="text-sm mt-2 opacity-70">{previewText}</p>
          </div>
        </div>

        <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
          <h3 className="font-bold text-sm uppercase text-ash-grey mb-4">Secondary Font (Body)</h3>
          <select
            value={settings?.secondary_font || 'Manrope'}
            onChange={(e) => setSettings({ ...settings, secondary_font: e.target.value })}
            className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm mb-4"
          >
            {Object.entries(fontLibrary).map(([category, fonts]) => (
              <optgroup key={category} label={category.charAt(0).toUpperCase() + category.slice(1)}>
                {Array.isArray(fonts) && fonts.map(font => (
                  <option key={font.family} value={font.family}>{font.family}</option>
                ))}
              </optgroup>
            ))}
          </select>
          {/* Preview */}
          <div 
            className="p-4 bg-bone-white/5 border border-ash-grey/20"
            style={{ fontFamily: settings?.secondary_font || 'Manrope' }}
          >
            <p className="text-lg">Secondary Font Preview</p>
            <p className="text-sm mt-2 opacity-70">{previewText}</p>
          </div>
        </div>
      </div>

      {/* Device Selector */}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm uppercase">Section-Wise Typography</h3>
        <div className="flex border border-ash-grey/30">
          {[
            { id: 'desktop', icon: Monitor, label: 'Desktop' },
            { id: 'tablet', icon: Tablet, label: 'Tablet' },
            { id: 'mobile', icon: Smartphone, label: 'Mobile' }
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveDevice(id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm ${
                activeDevice === id ? 'bg-bone-white/20' : 'hover:bg-ash-grey/10'
              }`}
              title={label}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Section-wise Controls */}
      <div className="space-y-3">
        {settings?.sections && Object.entries(settings.sections).map(([sectionKey, sectionSettings]) => (
          <div key={sectionKey} className="border border-ash-grey/20">
            {/* Section Header */}
            <button
              onClick={() => setExpandedSection(expandedSection === sectionKey ? null : sectionKey)}
              className="w-full flex items-center justify-between p-4 hover:bg-ash-grey/5"
            >
              <div className="flex items-center gap-3">
                <Type className="w-4 h-4 text-ash-grey" />
                <span className="font-medium">{SECTION_LABELS[sectionKey] || sectionKey}</span>
                <span className="text-xs text-ash-grey px-2 py-0.5 bg-ash-grey/20">
                  {sectionSettings.family}
                </span>
              </div>
              {expandedSection === sectionKey ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {/* Section Controls */}
            {expandedSection === sectionKey && (
              <div className="p-4 border-t border-ash-grey/20 bg-ash-grey/5">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  {/* Font Family */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Font Family</label>
                    <select
                      value={sectionSettings.family || 'Manrope'}
                      onChange={(e) => updateSection(sectionKey, 'family', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    >
                      {getAllFonts().map(font => (
                        <option key={font.family} value={font.family}>{font.family}</option>
                      ))}
                    </select>
                  </div>

                  {/* Font Weight */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Weight</label>
                    <select
                      value={sectionSettings.weight || '400'}
                      onChange={(e) => updateSection(sectionKey, 'weight', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    >
                      {FONT_WEIGHTS.map(w => (
                        <option key={w.value} value={w.value}>{w.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Font Size (Device-specific) */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">
                      Size ({activeDevice})
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={sectionSettings[`size_${activeDevice}`] || 16}
                        onChange={(e) => updateSection(sectionKey, `size_${activeDevice}`, parseInt(e.target.value))}
                        className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                        min={8}
                        max={120}
                      />
                      <span className="text-xs text-ash-grey">px</span>
                    </div>
                  </div>

                  {/* Text Transform */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Transform</label>
                    <select
                      value={sectionSettings.text_transform || 'none'}
                      onChange={(e) => updateSection(sectionKey, 'text_transform', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    >
                      {TEXT_TRANSFORMS.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                  {/* Letter Spacing */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Letter Spacing</label>
                    <select
                      value={sectionSettings.letter_spacing || '0'}
                      onChange={(e) => updateSection(sectionKey, 'letter_spacing', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    >
                      <option value="-0.05em">Tighter (-0.05em)</option>
                      <option value="-0.02em">Tight (-0.02em)</option>
                      <option value="0">Normal (0)</option>
                      <option value="0.05em">Wide (0.05em)</option>
                      <option value="0.1em">Wider (0.1em)</option>
                      <option value="0.2em">Widest (0.2em)</option>
                    </select>
                  </div>

                  {/* Line Height */}
                  <div>
                    <label className="block text-xs text-ash-grey uppercase mb-1">Line Height</label>
                    <select
                      value={sectionSettings.line_height || '1.5'}
                      onChange={(e) => updateSection(sectionKey, 'line_height', e.target.value)}
                      className="w-full bg-ash-grey/10 border border-ash-grey/20 px-3 py-2 text-sm"
                    >
                      <option value="1">1 (None)</option>
                      <option value="1.1">1.1 (Tight)</option>
                      <option value="1.25">1.25 (Snug)</option>
                      <option value="1.5">1.5 (Normal)</option>
                      <option value="1.625">1.625 (Relaxed)</option>
                      <option value="2">2 (Loose)</option>
                    </select>
                  </div>
                </div>

                {/* Live Preview */}
                <div className="border border-ash-grey/20 p-4 bg-bone-white/5">
                  <p className="text-xs text-ash-grey uppercase mb-2 flex items-center gap-2">
                    <Eye className="w-3 h-3" /> Preview
                  </p>
                  <p
                    style={{
                      fontFamily: sectionSettings.family,
                      fontWeight: sectionSettings.weight,
                      fontSize: `${sectionSettings[`size_${activeDevice}`] || 16}px`,
                      letterSpacing: sectionSettings.letter_spacing,
                      lineHeight: sectionSettings.line_height,
                      textTransform: sectionSettings.text_transform
                    }}
                  >
                    {sectionKey === 'banner' ? 'Premium Collection' : previewText}
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Custom Font Upload */}
      <div className="bg-ash-grey/10 border border-ash-grey/20 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-sm uppercase text-ash-grey">Custom Fonts</h3>
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 text-sm bg-bone-white/10 px-4 py-2 hover:bg-bone-white/20"
          >
            <Upload className="w-4 h-4" /> Upload Font
          </button>
        </div>
        
        {settings?.custom_fonts?.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {settings.custom_fonts.map(font => (
              <div key={font.id} className="p-3 border border-ash-grey/20 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{font.family}</p>
                  <p className="text-xs text-ash-grey">{font.weights?.join(', ')}</p>
                </div>
                <button className="p-1 text-red-400 hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ash-grey">No custom fonts uploaded yet. Upload .woff2 files to add custom fonts.</p>
        )}
      </div>

      {/* Font Upload Modal */}
      {showUploadModal && (
        <FontUploadModal onClose={() => setShowUploadModal(false)} onUpload={fetchData} />
      )}
    </div>
  );
};

// Font Upload Modal Component
const FontUploadModal = ({ onClose, onUpload }) => {
  const [fontName, setFontName] = useState('');
  const [fontFile, setFontFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!fontName || !fontFile) {
      toast.error('Please provide font name and file');
      return;
    }

    setUploading(true);
    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        
        await axios.post(`${API}/admin/custom-fonts`, {
          family: fontName,
          weights: ['400'],
          style: 'Custom uploaded font',
          files: {
            '400': base64
          }
        });
        
        toast.success('Font uploaded successfully');
        onUpload();
        onClose();
      };
      reader.readAsDataURL(fontFile);
    } catch (error) {
      toast.error('Failed to upload font');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-dheet-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-dheet-black border border-ash-grey/30 p-6 w-full max-w-md">
        <h3 className="font-bold text-lg uppercase mb-4">Upload Custom Font</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Font Family Name</label>
            <input
              type="text"
              value={fontName}
              onChange={(e) => setFontName(e.target.value)}
              placeholder="e.g., My Custom Font"
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-ash-grey uppercase mb-2">Font File (.woff2)</label>
            <input
              type="file"
              accept=".woff2,.woff"
              onChange={(e) => setFontFile(e.target.files[0])}
              className="w-full bg-ash-grey/10 border border-ash-grey/20 px-4 py-3 text-sm"
            />
          </div>

          <p className="text-xs text-ash-grey">
            Only .woff2 and .woff formats are supported. Make sure you have the license to use this font.
          </p>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-ash-grey/30 text-sm hover:bg-ash-grey/10"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="flex-1 px-4 py-2 bg-bone-white text-dheet-black font-bold text-sm hover:bg-sand-beige disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TypographyPanel;
