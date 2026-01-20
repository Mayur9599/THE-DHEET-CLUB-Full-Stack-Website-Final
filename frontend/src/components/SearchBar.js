import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Search, X, ArrowRight, Package, Tag, FileText, Loader2 } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SearchBar = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const debounceRef = useRef(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (query.length < 2) {
      setSuggestions([]);
      setShowResults(false);
      return;
    }

    // Debounce search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      fetchSuggestions();
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/search/suggestions?q=${encodeURIComponent(query)}`);
      setSuggestions(response.data);
      setShowResults(true);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
      handleClose();
    }
  };

  const handleSuggestionClick = (suggestion) => {
    navigate(suggestion.url);
    handleClose();
  };

  const handleClose = () => {
    setQuery('');
    setSuggestions([]);
    setShowResults(false);
    onClose();
  };

  const getIcon = (type) => {
    switch (type) {
      case 'product': return <Package className="w-4 h-4 text-ash-grey" />;
      case 'category': return <Tag className="w-4 h-4 text-ash-grey" />;
      case 'collection': return <Tag className="w-4 h-4 text-ash-grey" />;
      case 'page': return <FileText className="w-4 h-4 text-ash-grey" />;
      default: return <Search className="w-4 h-4 text-ash-grey" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-dheet-black/95 backdrop-blur-sm" data-testid="search-overlay">
      {/* Close button */}
      <button 
        onClick={handleClose}
        className="absolute top-4 right-4 md:top-8 md:right-8 text-bone-white hover:text-ash-grey transition-colors"
        aria-label="Close search"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="flex flex-col items-center justify-start pt-20 md:pt-32 px-4 h-full overflow-y-auto">
        {/* Search Form */}
        <form onSubmit={handleSearch} className="w-full max-w-2xl">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-ash-grey" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, categories, collections..."
              className="w-full bg-transparent border-b-2 border-bone-white/30 focus:border-bone-white text-bone-white text-xl md:text-2xl py-4 pl-14 pr-12 outline-none transition-colors placeholder:text-ash-grey"
              data-testid="search-input"
            />
            {loading && (
              <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 text-ash-grey animate-spin" />
            )}
          </div>
        </form>

        {/* Search Suggestions */}
        {showResults && (
          <div className="w-full max-w-2xl mt-8 space-y-2" data-testid="search-results">
            {suggestions.length > 0 ? (
              <>
                {suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full flex items-center gap-4 p-4 bg-bone-white/5 hover:bg-bone-white/10 border border-bone-white/10 transition-colors text-left group"
                  >
                    {suggestion.image ? (
                      <img src={suggestion.image} alt="" className="w-12 h-12 object-cover bg-ash-grey/20" />
                    ) : (
                      <div className="w-12 h-12 flex items-center justify-center bg-ash-grey/20">
                        {getIcon(suggestion.type)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-bone-white font-medium truncate">{suggestion.text}</p>
                      <p className="text-xs text-ash-grey uppercase tracking-wider">{suggestion.type}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-ash-grey group-hover:text-bone-white transition-colors" />
                  </button>
                ))}
                
                {/* View All Results */}
                {query.length >= 2 && (
                  <button
                    onClick={handleSearch}
                    className="w-full p-4 text-center text-ash-grey hover:text-bone-white border border-bone-white/10 hover:border-bone-white/30 transition-colors uppercase tracking-widest text-sm"
                  >
                    View all results for "{query}"
                  </button>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <Search className="w-12 h-12 text-ash-grey/50 mx-auto mb-4" />
                <p className="text-ash-grey">No results found for "{query}"</p>
                <p className="text-ash-grey/60 text-sm mt-2">Try different keywords or browse our collections</p>
              </div>
            )}
          </div>
        )}

        {/* Quick Links (when no query) */}
        {!showResults && query.length < 2 && (
          <div className="w-full max-w-2xl mt-12">
            <p className="text-ash-grey text-xs uppercase tracking-widest mb-4">Popular Searches</p>
            <div className="flex flex-wrap gap-2">
              {['Oversized', 'Black', 'Typography', 'New Arrivals', 'Sale'].map((term) => (
                <button
                  key={term}
                  onClick={() => setQuery(term)}
                  className="px-4 py-2 border border-bone-white/20 text-bone-white/80 hover:bg-bone-white hover:text-dheet-black transition-colors text-sm"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
