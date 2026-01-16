import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, User, Menu, X, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const Header = () => {
  const { user, logout } = useAuth();
  const { cartCount, wishlist } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShopDropdownOpen(false);
      }
    };

    if (shopDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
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
    <header className="fixed top-0 left-0 w-full z-50 bg-bone-white/95 backdrop-blur-md border-b border-ash-grey/20" data-testid="header">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3" data-testid="header-logo-link">
            <img 
              src="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/s1i9g0hv_UPSCALED%20ICON.png" 
              alt="THE DHEET CLUB" 
              className="h-14 w-14 object-contain"
              data-testid="header-logo-image"
            />
            <span className="text-sm font-syne font-bold uppercase tracking-[0.3em] hidden sm:block text-dheet-black">THE DHEET CLUB</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors" data-testid="nav-home">Home</Link>
            
            {/* Shop Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShopDropdownOpen(!shopDropdownOpen)}
                className="flex items-center gap-1 text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors" 
                data-testid="nav-shop"
              >
                Shop
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${shopDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {shopDropdownOpen && (
                <div className="absolute top-full left-0 mt-4 w-64 bg-bone-white border border-ash-grey/20 py-4 shadow-xl" data-testid="shop-dropdown">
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

            <Link to="/about" className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors" data-testid="nav-about">About</Link>
            <Link to="/contact" className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors" data-testid="nav-contact">Contact</Link>
          </nav>

          {/* Right Icons */}
          <div className="flex items-center gap-4">
            {user ? (
              <div className="hidden md:flex items-center gap-4 text-dheet-black">
                <Link to="/wishlist" className="relative" data-testid="header-wishlist-link">
                  <Heart className="w-5 h-5" />
                  {wishlist.length > 0 && (
                    <span className="absolute -top-2 -right-2 bg-dheet-black text-bone-white text-xs w-5 h-5 rounded-full flex items-center justify-center" data-testid="wishlist-count">
                      {wishlist.length}
                    </span>
                  )}
                </Link>
                <Link to="/cart" className="relative" data-testid="header-cart-link">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-dheet-black text-bone-white text-xs w-5 h-5 rounded-full flex items-center justify-center" data-testid="cart-count">
                      {cartCount}
                    </span>
                  )}
                </Link>
                <Link to="/dashboard" data-testid="header-dashboard-link">
                  <User className="w-5 h-5" />
                </Link>
              </div>
            ) : (
              <Link 
                to="/auth" 
                className="hidden md:block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors"
                data-testid="header-login-link"
              >
                Login
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              className="md:hidden text-dheet-black"
              data-testid="mobile-menu-button"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-6 space-y-4 bg-bone-white" data-testid="mobile-menu">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">Home</Link>
            
            {/* Mobile Shop Submenu */}
            <div className="space-y-2">
              <p className="text-sm uppercase tracking-widest font-bold text-dheet-black">Shop</p>
              {shopCollections.map((collection) => (
                <Link
                  key={collection.path}
                  to={collection.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block pl-4 text-sm uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors"
                >
                  {collection.name}
                </Link>
              ))}
            </div>

            <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">About</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">Contact</Link>
            {user ? (
              <>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">Wishlist ({wishlist.length})</Link>
                <Link to="/cart" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">Cart ({cartCount})</Link>
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">Dashboard</Link>
                <button onClick={handleLogout} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors text-left">Logout</button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors">Login</Link>
            )}
          </div>
        )}
      </div>
    </header>
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3" data-testid="header-logo-link">
            <img 
              src="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/s1i9g0hv_UPSCALED%20ICON.png" 
              alt="THE DHEET CLUB" 
              className="h-14 w-14 object-contain"
              data-testid="header-logo-image"
            />
            <span className="text-sm font-syne font-bold uppercase tracking-[0.3em] hidden sm:block">THE DHEET CLUB</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm uppercase tracking-widest hover:text-sand-beige transition-colors" data-testid="nav-home">Home</Link>
            
            {/* Shop Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShopDropdownOpen(!shopDropdownOpen)}
                className="flex items-center gap-1 text-sm uppercase tracking-widest hover:text-sand-beige transition-colors" 
                data-testid="nav-shop"
              >
                Shop
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${shopDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {shopDropdownOpen && (
                <div className="absolute top-full left-0 mt-4 w-64 bg-dheet-black border border-ash-grey/20 py-4 shadow-xl" data-testid="shop-dropdown">
                  {shopCollections.map((collection) => (
                    <button
                      key={collection.path}
                      onClick={() => handleCategoryClick(collection.path)}
                      className="w-full text-left px-6 py-3 text-sm uppercase tracking-widest text-ash-grey hover:text-bone-white hover:bg-ash-grey/5 transition-colors"
                      data-testid={`dropdown-${collection.name.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      {collection.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link to="/about" className="text-sm uppercase tracking-widest hover:text-sand-beige transition-colors" data-testid="nav-about">About</Link>
            <Link to="/contact" className="text-sm uppercase tracking-widest hover:text-sand-beige transition-colors" data-testid="nav-contact">Contact</Link>
          </nav>

          {/* Right Icons */}
          <div className="flex items-center gap-4">
            {user ? (
              <div className="hidden md:flex items-center gap-4">
                <Link to="/wishlist" className="relative" data-testid="header-wishlist-link">
                  <Heart className="w-5 h-5" />
                  {wishlist.length > 0 && (
                    <span className="absolute -top-2 -right-2 bg-bone-white text-dheet-black text-xs w-5 h-5 rounded-full flex items-center justify-center" data-testid="wishlist-count">
                      {wishlist.length}
                    </span>
                  )}
                </Link>
                <Link to="/cart" className="relative" data-testid="header-cart-link">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-bone-white text-dheet-black text-xs w-5 h-5 rounded-full flex items-center justify-center" data-testid="cart-count">
                      {cartCount}
                    </span>
                  )}
                </Link>
                <Link to="/dashboard" data-testid="header-dashboard-link">
                  <User className="w-5 h-5" />
                </Link>
              </div>
            ) : (
              <Link 
                to="/auth" 
                className="hidden md:block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors"
                data-testid="header-login-link"
              >
                Login
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              className="md:hidden"
              data-testid="mobile-menu-button"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-6 space-y-4" data-testid="mobile-menu">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">Home</Link>
            
            {/* Mobile Shop Submenu */}
            <div className="space-y-2">
              <p className="text-sm uppercase tracking-widest font-bold">Shop</p>
              {shopCollections.map((collection) => (
                <Link
                  key={collection.path}
                  to={collection.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block pl-4 text-sm uppercase tracking-widest text-ash-grey hover:text-bone-white transition-colors"
                >
                  {collection.name}
                </Link>
              ))}
            </div>

            <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">About</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">Contact</Link>
            {user ? (
              <>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">Wishlist ({wishlist.length})</Link>
                <Link to="/cart" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">Cart ({cartCount})</Link>
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">Dashboard</Link>
                <button onClick={handleLogout} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors text-left">Logout</button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="block text-sm uppercase tracking-widest hover:text-sand-beige transition-colors">Login</Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
