import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { 
  Search, X, Command, ArrowRight, Package, ShoppingCart, Settings, 
  Home, FileText, Users, Truck, DollarSign, Tag, Layers, Palette,
  Shield, LayoutDashboard, ChevronRight
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Category icons mapping
const CATEGORY_ICONS = {
  'Homepage Sections': Home,
  'Products': Package,
  'Orders': ShoppingCart,
  'Settings': Settings,
  'Categories': Tag,
  'Collections': Layers,
  'Coupons': Tag,
  'Delivery Partners': Truck,
  'Expense Categories': DollarSign,
  'CMS Pages': FileText,
  'Admin Users': Users,
  'Admin Pages': LayoutDashboard
};

const GlobalSearch = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ categories: {}, total: 0 });
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const debounceRef = useRef(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery('');
      setResults({ categories: {}, total: 0 });
      setSelectedIndex(-1);
    }
  }, [isOpen]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Cmd/Ctrl + K to open
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (!isOpen) {
          // This should be handled by parent component
        }
      }
      
      // Escape to close
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Search with debounce
  const performSearch = useCallback(async (searchQuery) => {
    if (!searchQuery || searchQuery.length < 2) {
      setResults({ categories: {}, total: 0 });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${API}/admin/global-search`, {
        params: { q: searchQuery }
      });
      setResults(response.data);
      setSelectedIndex(-1);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch suggestions
  const fetchSuggestions = useCallback(async (searchQuery) => {
    if (!searchQuery || searchQuery.length < 1) {
      setSuggestions([]);
      return;
    }

    try {
      const response = await axios.get(`${API}/admin/global-search/suggestions`, {
        params: { q: searchQuery }
      });
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error('Suggestions failed:', error);
    }
  }, []);

  // Handle input change with debounce
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      performSearch(query);
      fetchSuggestions(query);
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, performSearch, fetchSuggestions]);

  // Get flat list of all results for keyboard navigation
  const getAllResults = useCallback(() => {
    const all = [];
    Object.entries(results.categories).forEach(([category, items]) => {
      items.forEach(item => {
        all.push({ ...item, category });
      });
    });
    return all;
  }, [results]);

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    const allResults = getAllResults();
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, allResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      const selected = allResults[selectedIndex];
      if (selected?.deep_link) {
        handleResultClick(selected.deep_link);
      }
    }
  };

  // Handle result click - navigate to deep link
  const handleResultClick = (deepLink) => {
    onClose();
    
    // Parse the deep link
    const url = new URL(deepLink, window.location.origin);
    const params = new URLSearchParams(url.search);
    
    // Navigate to admin with the tab parameter
    const tab = params.get('tab');
    const section = params.get('section');
    
    if (tab) {
      // Build the URL for the admin panel
      let targetUrl = '/admin';
      const queryParams = new URLSearchParams();
      
      if (tab) queryParams.set('tab', tab);
      if (section) queryParams.set('section', section);
      
      // Add all other params
      for (const [key, value] of params.entries()) {
        if (key !== 'tab' && key !== 'section') {
          queryParams.set(key, value);
        }
      }
      
      if (queryParams.toString()) {
        targetUrl += '?' + queryParams.toString();
      }
      
      navigate(targetUrl);
      
      // Dispatch custom event for admin panel to handle
      window.dispatchEvent(new CustomEvent('adminNavigate', { 
        detail: { tab, section, params: Object.fromEntries(params) }
      }));
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    performSearch(suggestion);
  };

  if (!isOpen) return null;

  const allResults = getAllResults();
  let currentIndex = 0;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-dheet-black/80 backdrop-blur-sm z-[100]"
        onClick={onClose}
      />

      {/* Search Modal */}
      <div className="fixed inset-x-4 top-[10%] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl z-[101]">
        <div className="bg-dheet-black border border-ash-grey/30 shadow-2xl overflow-hidden" data-testid="global-search-modal">
          {/* Search Input */}
          <div className="flex items-center gap-3 p-4 border-b border-ash-grey/20">
            <Search className="w-5 h-5 text-ash-grey flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search everything..."
              className="flex-1 bg-transparent text-bone-white placeholder-ash-grey outline-none text-lg"
              data-testid="global-search-input"
            />
            <div className="flex items-center gap-2">
              {loading && (
                <div className="w-4 h-4 border-2 border-ash-grey/30 border-t-bone-white rounded-full animate-spin" />
              )}
              <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs text-ash-grey bg-ash-grey/20 rounded">
                ESC
              </kbd>
              <button onClick={onClose} className="p-1 hover:bg-ash-grey/20 rounded">
                <X className="w-5 h-5 text-ash-grey" />
              </button>
            </div>
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && query.length > 0 && query.length < 3 && (
            <div className="p-3 border-b border-ash-grey/20">
              <p className="text-xs text-ash-grey mb-2">Suggestions</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.slice(0, 6).map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="px-3 py-1 text-sm bg-ash-grey/10 hover:bg-ash-grey/20 rounded-full transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          <div 
            ref={resultsRef}
            className="max-h-[60vh] overflow-y-auto"
          >
            {results.total === 0 && query.length >= 2 && !loading && (
              <div className="p-8 text-center text-ash-grey">
                <Search className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>No results found for "{query}"</p>
                <p className="text-sm mt-2">Try different keywords or check spelling</p>
              </div>
            )}

            {query.length < 2 && (
              <div className="p-6">
                <p className="text-sm text-ash-grey mb-4">Quick Actions</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {[
                    { name: 'Dashboard', icon: LayoutDashboard, link: '/admin?tab=dashboard' },
                    { name: 'Products', icon: Package, link: '/admin?tab=products' },
                    { name: 'Orders', icon: ShoppingCart, link: '/admin?tab=orders' },
                    { name: 'Homepage', icon: Home, link: '/admin?tab=homepage' },
                    { name: 'Settings', icon: Settings, link: '/admin?tab=settings' },
                    { name: 'Branding', icon: Palette, link: '/admin?tab=branding' },
                  ].map((action) => (
                    <button
                      key={action.name}
                      onClick={() => handleResultClick(action.link)}
                      className="flex items-center gap-3 p-3 hover:bg-ash-grey/10 transition-colors text-left"
                    >
                      <action.icon className="w-5 h-5 text-ash-grey" />
                      <span className="text-sm">{action.name}</span>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-ash-grey mt-4 text-center">
                  Type at least 2 characters to search
                </p>
              </div>
            )}

            {Object.entries(results.categories).map(([category, items]) => {
              const CategoryIcon = CATEGORY_ICONS[category] || FileText;
              
              return (
                <div key={category} className="border-b border-ash-grey/10 last:border-b-0">
                  <div className="px-4 py-2 bg-ash-grey/5 flex items-center gap-2">
                    <CategoryIcon className="w-4 h-4 text-ash-grey" />
                    <span className="text-xs uppercase tracking-wider text-ash-grey font-medium">
                      {category}
                    </span>
                    <span className="text-xs text-ash-grey/60">({items.length})</span>
                  </div>
                  
                  {items.slice(0, 5).map((item) => {
                    const itemIndex = currentIndex++;
                    const isSelected = selectedIndex === itemIndex - items.indexOf(item);
                    
                    return (
                      <button
                        key={item.id || item.name}
                        onClick={() => handleResultClick(item.deep_link)}
                        className={`w-full px-4 py-3 flex items-center justify-between hover:bg-ash-grey/10 transition-colors text-left ${
                          allResults.indexOf(item) === selectedIndex ? 'bg-ash-grey/20' : ''
                        }`}
                        data-testid={`search-result-${item.id || item.name}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">
                              {item.name || item.title || item.code || item.id}
                            </span>
                            {item.type && (
                              <span className="text-xs px-2 py-0.5 bg-ash-grey/20 rounded text-ash-grey">
                                {item.type}
                              </span>
                            )}
                          </div>
                          {item.matches && item.matches.length > 0 && (
                            <div className="text-xs text-ash-grey mt-1 truncate">
                              <span className="text-ash-grey/60">{item.matches[0].field}:</span>{' '}
                              <span dangerouslySetInnerHTML={{ 
                                __html: String(item.matches[0].value || '').replace(/\*\*(.*?)\*\*/g, '<mark class="bg-yellow-500/30 text-bone-white px-0.5">$1</mark>')
                              }} />
                            </div>
                          )}
                          {(item.collection || item.status || item.role || item.discount) && (
                            <div className="text-xs text-ash-grey mt-1">
                              {item.collection && <span>{item.collection}</span>}
                              {item.status && <span className="capitalize">{item.status}</span>}
                              {item.role && <span className="capitalize">{item.role}</span>}
                              {item.discount && <span>{item.discount} off</span>}
                              {item.price && <span> • ₹{item.price}</span>}
                              {item.total && <span> • ₹{item.total}</span>}
                            </div>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-ash-grey/50 flex-shrink-0" />
                      </button>
                    );
                  })}
                  
                  {items.length > 5 && (
                    <div className="px-4 py-2 text-xs text-ash-grey">
                      + {items.length - 5} more results
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-ash-grey/20 flex items-center justify-between text-xs text-ash-grey">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-ash-grey/20 rounded">↑</kbd>
                <kbd className="px-1.5 py-0.5 bg-ash-grey/20 rounded">↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-ash-grey/20 rounded">↵</kbd>
                Select
              </span>
            </div>
            {results.total > 0 && (
              <span>{results.total} results</span>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

// Search trigger button for header
export const GlobalSearchTrigger = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 bg-ash-grey/10 hover:bg-ash-grey/20 transition-colors text-sm text-ash-grey"
      data-testid="global-search-trigger"
    >
      <Search className="w-4 h-4" />
      <span className="hidden sm:inline">Search...</span>
      <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-ash-grey/20 rounded text-xs">
        <Command className="w-3 h-3" />K
      </kbd>
    </button>
  );
};

export default GlobalSearch;
