import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-dheet-black border-t border-ash-grey/10 py-16" data-testid="footer">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <img 
              src="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/s1i9g0hv_UPSCALED%20ICON.png" 
              alt="THE DHEET CLUB" 
              className="h-12 w-12 object-contain"
              data-testid="footer-logo"
            />
            <p className="text-sm font-syne font-bold uppercase tracking-[0.3em]">THE DHEET CLUB</p>
            <p className="text-sm text-ash-grey uppercase tracking-widest">Silent Power</p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Shop</h3>
            <div className="space-y-3">
              <Link to="/shop?collection=all" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">All T-Shirts</Link>
              <Link to="/shop?collection=oversized" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Oversized T-Shirts</Link>
              <Link to="/shop?collection=regular" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Regular Fit T-Shirts</Link>
              <Link to="/shop?collection=graphic" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Graphic T-Shirts</Link>
              <Link to="/shop?collection=minimal" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Minimal T-Shirts</Link>
              <Link to="/shop?collection=drop" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Drop Collection</Link>
            </div>
          </div>

          {/* About */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-4">About</h3>
            <div className="space-y-3">
              <Link to="/about" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Our Story</Link>
              <Link to="/contact" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Contact Us</Link>
            </div>
          </div>

          {/* Policies */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Legal</h3>
            <div className="space-y-3">
              <Link to="/privacy" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Terms & Conditions</Link>
              <Link to="/shipping" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Shipping Policy</Link>
              <Link to="/returns" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Return & Refund</Link>
              <Link to="/cancellation" className="block text-sm text-ash-grey hover:text-bone-white transition-colors">Cancellation Policy</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;