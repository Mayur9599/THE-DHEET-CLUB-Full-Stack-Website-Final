import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Instagram, Facebook, Twitter, Youtube, Phone, Mail, MapPin } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Main brand logo - Original colors, NO INVERSION
const BRAND_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

// Social icon mapping
const SOCIAL_ICONS = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  youtube: Youtube
};

const Footer = () => {
  const [brandInfo, setBrandInfo] = useState(null);

  useEffect(() => {
    fetchBrandInfo();
  }, []);

  const fetchBrandInfo = async () => {
    try {
      const response = await axios.get(`${API}/brand-info`);
      setBrandInfo(response.data);
    } catch (error) {
      console.error('Failed to fetch brand info:', error);
    }
  };

  // Get visible contact details
  const visibleContacts = brandInfo?.contact_details?.filter(c => c.is_visible) || [];
  const visibleAddresses = brandInfo?.addresses?.filter(a => a.is_visible) || [];
  const socialLinks = brandInfo?.social_links || {};

  // Filter social links that have values
  const activeSocials = Object.entries(socialLinks).filter(([_, url]) => url);

  return (
    <footer 
      className="bg-bone-white border-t border-ash-grey/20 py-12 sm:py-16" 
      data-testid="footer"
    >
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 sm:gap-10 md:gap-8">
          
          {/* Brand Logo & Tagline + Social Links */}
          <div className="col-span-2 md:col-span-1 flex flex-col items-center md:items-start">
            <Link to="/" className="inline-block">
              <img 
                src={BRAND_LOGO}
                alt={brandInfo?.brand_name || "THE DHEET CLUB"}
                className="h-12 sm:h-16 w-auto object-contain"
                style={{ filter: 'none' }}
                data-testid="footer-logo"
              />
            </Link>
            <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-[0.2em] mt-3 text-center md:text-left" data-testid="footer-tagline">
              {brandInfo?.tagline || "Silent Power"}
            </p>
            
            {/* Social Links */}
            {activeSocials.length > 0 && (
              <div className="flex items-center gap-4 mt-6">
                {activeSocials.map(([platform, url]) => {
                  const Icon = SOCIAL_ICONS[platform];
                  if (!Icon) return null;
                  return (
                    <a
                      key={platform}
                      href={url.startsWith('http') ? url : `https://${platform}.com/${url.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ash-grey hover:text-dheet-black transition-colors"
                      aria-label={platform}
                    >
                      <Icon className="w-5 h-5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Shop Links */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Shop</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link to="/shop?collection=all" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                All T-Shirts
              </Link>
              <Link to="/shop?collection=oversized" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Oversized
              </Link>
              <Link to="/shop?collection=regular" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Regular Fit
              </Link>
              <Link to="/shop?collection=typography" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Typography
              </Link>
            </div>
          </div>

          {/* Quick Links */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Quick Links</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link to="/about" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Our Story
              </Link>
              <Link to="/contact" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Contact Us
              </Link>
              <Link to="/track" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Track Order
              </Link>
            </div>
          </div>

          {/* Legal Links */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Legal</h3>
            <div className="space-y-2 sm:space-y-3">
              <Link to="/privacy" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Terms
              </Link>
              <Link to="/shipping" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Shipping
              </Link>
              <Link to="/returns" className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors">
                Returns
              </Link>
            </div>
          </div>

          {/* Contact Info */}
          <div className="col-span-2 md:col-span-1 text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Contact</h3>
            <div className="space-y-3">
              {/* Dynamic contacts from backend */}
              {visibleContacts.length > 0 ? (
                visibleContacts.slice(0, 3).map((contact, idx) => (
                  <div key={idx} className="flex items-center justify-center md:justify-start gap-2 text-xs sm:text-sm text-ash-grey">
                    {contact.type === 'phone' && <Phone className="w-4 h-4" />}
                    {contact.type === 'whatsapp' && <Phone className="w-4 h-4" />}
                    {contact.type === 'email' && <Mail className="w-4 h-4" />}
                    <span>{contact.value}</span>
                  </div>
                ))
              ) : (
                <>
                  {brandInfo?.support_email && (
                    <div className="flex items-center justify-center md:justify-start gap-2 text-xs sm:text-sm text-ash-grey">
                      <Mail className="w-4 h-4" />
                      <span>{brandInfo.support_email}</span>
                    </div>
                  )}
                  {brandInfo?.support_phone && (
                    <div className="flex items-center justify-center md:justify-start gap-2 text-xs sm:text-sm text-ash-grey">
                      <Phone className="w-4 h-4" />
                      <span>{brandInfo.support_phone}</span>
                    </div>
                  )}
                </>
              )}
              
              {/* Business hours */}
              {brandInfo?.business_hours && (
                <p className="text-xs text-ash-grey/80 mt-4">
                  {brandInfo.business_hours}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Brand Name */}
        <div className="mt-12 sm:mt-16 pt-8 border-t border-ash-grey/20 text-center">
          <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">
            {brandInfo?.brand_name || "The Dheet Club"}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
