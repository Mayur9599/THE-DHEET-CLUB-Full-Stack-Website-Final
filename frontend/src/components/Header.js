import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, User, Menu, X, ChevronDown, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import axios from 'axios';
import SearchBar from './SearchBar';
import AnnouncementBar from './AnnouncementBar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Fallback logo
const DEFAULT_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

const Header = () => {
  const { user, logout } = useAuth();
  const { cartCount, wishlist } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [logoSettings, setLogoSettings] = useState(null);
  const [announcementHeight, setAnnouncementHeight] = useState(0);
  const [headerSettings, setHeaderSettings] = useState({
    height_desktop: 80,
    height_mobile: 64,
    logo_max_height_desktop: 40,
    logo_max_height_mobile: 32,
    padding_x_desktop: 32,
    padding_x_mobile: 16,
    sticky: true,
    background_color: '#EDE9E2',
    text_color: '#0E0E0E'
  });
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchLogoSettings();
    fetchHeaderSettings();
  }, []);

  const fetchLogoSettings = async () => {
    try {
      const response = await axios.get(`${API}/logo`);
      setLogoSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch logo settings:', error);
    }
  };

  const fetchHeaderSettings = async () => {
    try {
      const response = await axios.get(`${API}/header-settings`);
      setHeaderSettings(prev => ({ ...prev, ...response.data }));
    } catch (error) {
      console.error('Failed to fetch header settings:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShopDropdownOpen(false);
      }
    };

    if (shopDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [shopDropdownOpen]);

  const shopCollections = [
    { name: 'All T-Shirts', path: '/shop?collection=all' },
    { name: 'Oversized T-Shirts', path: '/shop?collection=oversized' },
    { name: 'Regular Fit T-Shirts', path: '/shop?collection=regular' },
    { name: 'Typography T-Shirts', path: '/shop?collection=typography' },
  ];

  const handleCategoryClick = (path) => {
    setShopDropdownOpen(false);
    navigate(path);
  };

  return (
    <>
      {/* Announcement Bar - Above Header */}
      <div className={`${headerSettings.sticky ? 'fixed' : 'relative'} top-0 left-0 w-full z-[60]`}>
        <AnnouncementBar onHeightChange={setAnnouncementHeight} />
      </div>

      {/* Main Header */}
      <header 
        className={`${headerSettings.sticky ? 'fixed' : 'relative'} left-0 w-full z-50 border-b border-ash-grey/20`}
        data-testid="header"
        style={{ 
          minHeight: 'auto',
          backgroundColor: headerSettings.background_color || '#EDE9E2',
          top: headerSettings.sticky ? `${announcementHeight}px` : 0
        }}
      >
        <div 
          className="max-w-[1400px] mx-auto"
          style={{
            paddingLeft: `${headerSettings.padding_x_mobile}px`,
            paddingRight: `${headerSettings.padding_x_mobile}px`
          }}
        >
          <style>{`
            @media (min-width: 768px) {
              [data-testid="header"] > div {
                padding-left: ${headerSettings.padding_x_desktop}px !important;
                padding-right: ${headerSettings.padding_x_desktop}px !important;
              }
              [data-testid="header-inner"] {
                height: ${headerSettings.height_desktop}px !important;
              }
              [data-testid="header-logo-image"] {
                max-height: ${headerSettings.logo_max_height_desktop}px !important;
                width: auto !important;
              }
            }
          `}</style>
          <div 
            className="flex items-center justify-between"
            data-testid="header-inner"
            style={{ 
              height: `${headerSettings.height_mobile}px`,
              color: headerSettings.text_color || '#0E0E0E'
            }}
          >
          
          {/* Logo - Primary Brand Element */}
          <Link 
            to="/" 
            className="flex items-center flex-shrink-0" 
            data-testid="header-logo-link"
          >
            <img 
              src={logoSettings?.logo_url || DEFAULT_LOGO}
              alt={logoSettings?.alt_text || "THE DHEET CLUB"} 
              className="object-contain transition-all"
              style={{ 
                filter: 'none',
                imageRendering: 'auto',
                maxHeight: `${headerSettings.logo_max_height_mobile}px`,
                width: 'auto'
              }}
              data-testid="header-logo-image"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link 
              to="/" 
              className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium" 
              data-testid="nav-home"
            >
              Home
            </Link>
            
            {/* Shop Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShopDropdownOpen(!shopDropdownOpen)}
                className="flex items-center gap-1 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium" 
                data-testid="nav-shop"
              >
                Shop
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${shopDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {shopDropdownOpen && (
                <div 
                  className="absolute top-full left-0 mt-4 w-64 bg-bone-white border border-ash-grey/20 py-4 shadow-xl z-50" 
                  data-testid="shop-dropdown"
                >
                  {shopCollections.map((collection) => (
                    <button
                      key={collection.path}
                      onClick={() => handleCategoryClick(collection.path)}
                      className="w-full text-left px-6 py-3 text-sm uppercase tracking-widest text-ash-grey hover:text-dheet-black hover:bg-sand-beige/30 transition-colors"
                      data-testid={`dropdown-${collection.name.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      {collection.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link 
              to="/about" 
              className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium" 
              data-testid="nav-about"
            >
              About
            </Link>
            <Link 
              to="/contact" 
              className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium" 
              data-testid="nav-contact"
            >
              Contact
            </Link>
          </nav>

          {/* Right Icons */}
          <div className="flex items-center gap-3 md:gap-4">
            {/* Search Button */}
            <button 
              onClick={() => setSearchOpen(true)}
              className="p-1 text-dheet-black hover:text-ash-grey transition-colors"
              data-testid="header-search-btn"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            {user ? (
              <div className="hidden md:flex items-center gap-4 text-dheet-black">
                <Link to="/wishlist" className="relative p-1" data-testid="header-wishlist-link">
                  <Heart className="w-5 h-5" />
                  {wishlist.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-dheet-black text-bone-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold" data-testid="wishlist-count">
                      {wishlist.length}
                    </span>
                  )}
                </Link>
                <Link to="/cart" className="relative p-1" data-testid="header-cart-link">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-dheet-black text-bone-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold" data-testid="cart-count">
                      {cartCount}
                    </span>
                  )}
                </Link>
                <Link to="/dashboard" className="p-1" data-testid="header-dashboard-link">
                  <User className="w-5 h-5" />
                </Link>
              </div>
            ) : (
              <Link 
                to="/auth" 
                className="hidden md:block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium"
                data-testid="header-login-link"
              >
                Login
              </Link>
            )}

            {/* Mobile Icons */}
            {user && (
              <div className="flex md:hidden items-center gap-2 text-dheet-black">
                <Link to="/cart" className="relative p-1" data-testid="mobile-cart-link">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-dheet-black text-bone-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                      {cartCount}
                    </span>
                  )}
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              className="md:hidden text-dheet-black p-1"
              data-testid="mobile-menu-button"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu - Full Width Dropdown */}
        {mobileMenuOpen && (
          <div 
            className="md:hidden py-6 space-y-4 bg-bone-white border-t border-ash-grey/10" 
            data-testid="mobile-menu"
          >
            <Link 
              to="/" 
              onClick={() => setMobileMenuOpen(false)} 
              className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium"
            >
              Home
            </Link>
            
            {/* Mobile Shop Submenu */}
            <div className="space-y-2">
              <p className="py-2 text-sm uppercase tracking-widest font-bold text-dheet-black">Shop</p>
              {shopCollections.map((collection) => (
                <Link
                  key={collection.path}
                  to={collection.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block pl-4 py-2 text-sm uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors"
                >
                  {collection.name}
                </Link>
              ))}
            </div>

            <Link 
              to="/about" 
              onClick={() => setMobileMenuOpen(false)} 
              className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium"
            >
              About
            </Link>
            <Link 
              to="/contact" 
              onClick={() => setMobileMenuOpen(false)} 
              className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium"
            >
              Contact
            </Link>
            
            <div className="pt-4 border-t border-ash-grey/10 space-y-2">
              {user ? (
                <>
                  <Link 
                    to="/wishlist" 
                    onClick={() => setMobileMenuOpen(false)} 
                    className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors"
                  >
                    Wishlist ({wishlist.length})
                  </Link>
                  <Link 
                    to="/cart" 
                    onClick={() => setMobileMenuOpen(false)} 
                    className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors"
                  >
                    Cart ({cartCount})
                  </Link>
                  <Link 
                    to="/dashboard" 
                    onClick={() => setMobileMenuOpen(false)} 
                    className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors"
                  >
                    My Account
                  </Link>
                  <button 
                    onClick={handleLogout} 
                    className="block py-2 text-sm uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors text-left w-full"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link 
                  to="/auth" 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="block py-2 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors font-medium"
                >
                  Login / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Search Overlay */}
      <SearchBar isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
    </>
  );
};

export default Header;
