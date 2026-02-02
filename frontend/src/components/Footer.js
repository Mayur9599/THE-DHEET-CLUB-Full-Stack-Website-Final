import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Instagram, Facebook, Twitter, Youtube, Phone, Mail, MapPin } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Fallback logo
const DEFAULT_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

// Social icon mapping
const SOCIAL_ICONS = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  youtube: Youtube
};

const Footer = () => {
  const [brandInfo, setBrandInfo] = useState(null);
  const [logoSettings, setLogoSettings] = useState(null);
  const [cmsPages, setCmsPages] = useState([]);
  const [copyright, setCopyright] = useState({ text: '', enabled: true });
  const navigate = useNavigate();

  useEffect(() => {
    fetchBrandInfo();
    fetchLogoSettings();
    fetchCMSPages();
    fetchCopyright();
  }, []);

  const fetchBrandInfo = async () => {
    try {
      const response = await axios.get(`${API}/brand-info`);
      setBrandInfo(response.data);
    } catch (error) {
      console.error('Failed to fetch brand info:', error);
    }
  };

  const fetchLogoSettings = async () => {
    try {
      const response = await axios.get(`${API}/logo`);
      setLogoSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch logo settings:', error);
    }
  };

  const fetchCMSPages = async () => {
    try {
      const response = await axios.get(`${API}/pages`);
      // Filter only pages that should show in footer
      setCmsPages(response.data.filter(p => p.show_in_footer));
    } catch (error) {
      console.error('Failed to fetch CMS pages:', error);
    }
  };

  const fetchCopyright = async () => {
    try {
      const response = await axios.get(`${API}/copyright`);
      setCopyright(response.data);
    } catch (error) {
      console.error('Failed to fetch copyright:', error);
    }
  };

  // Handle footer link click with scroll to top
  const handleFooterLinkClick = (path) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 md:gap-8">
          
          {/* Brand Logo & Tagline + Social Links */}
          <div className="col-span-2 md:col-span-1 flex flex-col items-center md:items-start">
            <Link to="/" className="inline-block" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <img 
                src={logoSettings?.logo_url || DEFAULT_LOGO}
                alt={logoSettings?.alt_text || brandInfo?.brand_name || "THE DHEET CLUB"}
                className="w-auto object-contain"
                style={{ 
                  filter: 'none',
                  width: `${logoSettings?.footer_width || 100}px`,
                  height: 'auto'
                }}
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

          {/* Quick Links - CMS-Driven */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Quick Links</h3>
            <div className="space-y-2 sm:space-y-3">
              {/* CMS pages assigned to quick_links section */}
              {cmsPages.filter(p => p.footer_section === 'quick_links').map(page => (
                <button 
                  key={page.id} 
                  onClick={() => handleFooterLinkClick(`/page/${page.slug}`)} 
                  className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left"
                >
                  {page.title}
                </button>
              ))}
              {/* Static quick links */}
              <button onClick={() => handleFooterLinkClick('/contact')} className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left">
                Contact Us
              </button>
              <button onClick={() => handleFooterLinkClick('/track')} className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left">
                Track Order
              </button>
            </div>
          </div>

          {/* Legal Links - CMS-Driven (only legal section pages) */}
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Legal</h3>
            <div className="space-y-2 sm:space-y-3">
              {cmsPages.filter(p => p.footer_section === 'legal' || (!p.footer_section && p.slug !== 'about')).length > 0 ? (
                cmsPages
                  .filter(p => p.footer_section === 'legal' || (!p.footer_section && p.slug !== 'about'))
                  .map(page => (
                    <button 
                      key={page.id} 
                      onClick={() => handleFooterLinkClick(`/page/${page.slug}`)} 
                      className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left"
                    >
                      {page.title}
                    </button>
                  ))
              ) : (
                <>
                  <button onClick={() => handleFooterLinkClick('/page/privacy')} className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left">
                    Privacy
                  </button>
                  <button onClick={() => handleFooterLinkClick('/page/terms')} className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left">
                    Terms
                  </button>
                  <button onClick={() => handleFooterLinkClick('/page/shipping')} className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left">
                    Shipping
                  </button>
                  <button onClick={() => handleFooterLinkClick('/page/returns')} className="block text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors w-full text-center md:text-left">
                    Returns
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Copyright Section */}
        <div className="mt-12 sm:mt-16 pt-8 border-t border-ash-grey/20 text-center">
          {copyright.enabled && copyright.text ? (
            <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest" data-testid="footer-copyright">
              {copyright.text}
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">
              {brandInfo?.brand_name || "The Dheet Club"}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
