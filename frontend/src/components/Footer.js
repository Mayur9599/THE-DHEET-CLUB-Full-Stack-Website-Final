import React from 'react';
import { Link } from 'react-router-dom';

// Main brand logo - Original colors, NO INVERSION
const BRAND_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

const Footer = () => {
  return (
    <footer 
      className="bg-bone-white border-t border-ash-grey/20 py-12 sm:py-16" 
      data-testid="footer"
    >
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 md:gap-12">
          
          {/* Brand Logo & Tagline - Always Centered Below Logo */}
          <div className="col-span-2 md:col-span-1 flex flex-col items-center">
            <Link to="/" className="inline-block">
              <img 
                src={BRAND_LOGO}
                alt="THE DHEET CLUB" 
                className="h-12 sm:h-16 w-auto object-contain"
                style={{ filter: 'none' }} /* Original logo colors - NO INVERSION */
                data-testid="footer-logo"
              />
            </Link>
            {/* Tagline - Centered exactly below the logo (both mobile & desktop) */}
            <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-[0.2em] mt-3 text-center" data-testid="footer-tagline">
              Silent Power
            </p>
          </div>

          {/* Shop Links */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Shop</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link 
                to="/shop?collection=all" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                All T-Shirts
              </Link>
              <Link 
                to="/shop?collection=oversized" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Oversized
              </Link>
              <Link 
                to="/shop?collection=regular" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Regular Fit
              </Link>
              <Link 
                to="/shop?collection=typography" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Typography
              </Link>
            </div>
          </div>

          {/* About Links */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">About</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link 
                to="/about" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Our Story
              </Link>
              <Link 
                to="/contact" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </div>

          {/* Legal Links */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Legal</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link 
                to="/privacy" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Privacy
              </Link>
              <Link 
                to="/terms" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Terms
              </Link>
              <Link 
                to="/shipping" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Shipping
              </Link>
              <Link 
                to="/returns" 
                className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors"
              >
                Returns
              </Link>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 sm:mt-16 pt-8 border-t border-ash-grey/20 text-center">
          <p className="text-xs sm:text-sm text-ash-grey">
            &copy; {new Date().getFullYear()} THE DHEET CLUB. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
