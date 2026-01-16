import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-dheet-black text-bone-white border-t border-ash-grey/10 py-10 sm:py-12 md:py-16" data-testid="footer">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 md:gap-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1 space-y-3 sm:space-y-4">
            <img 
              src="https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/g7hyzqnb_The%20Dheet%20Club%20Icon.png" 
              alt="THE DHEET CLUB" 
              className="h-10 w-10 sm:h-12 sm:w-12 object-contain"
              data-testid="footer-logo"
            />
            <p className="text-xs sm:text-sm font-syne font-bold uppercase tracking-[0.2em] sm:tracking-[0.3em]">THE DHEET CLUB</p>
            <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">Silent Power</p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4">Shop</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link to="/shop?collection=all" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">All T-Shirts</Link>
              <Link to="/shop?collection=oversized" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Oversized</Link>
              <Link to="/shop?collection=regular" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Regular Fit</Link>
              <Link to="/shop?collection=typography" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Typography</Link>
            </div>
          </div>

          {/* About */}
          <div>
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4">About</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link to="/about" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Our Story</Link>
              <Link to="/contact" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Contact Us</Link>
            </div>
          </div>

          {/* Policies */}
          <div>
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4">Legal</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link to="/privacy" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Privacy</Link>
              <Link to="/terms" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Terms</Link>
              <Link to="/shipping" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Shipping</Link>
              <Link to="/returns" className="block text-xs sm:text-sm text-ash-grey hover:text-bone-white transition-colors">Returns</Link>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-10 sm:mt-12 md:mt-16 pt-6 sm:pt-8 border-t border-ash-grey/10 text-center">
          <p className="text-xs sm:text-sm text-ash-grey">&copy; {new Date().getFullYear()} THE DHEET CLUB. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
