import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Default values (fallback)
const DEFAULT_SEO = {
  site_name: 'THE DHEET CLUB',
  default_title: 'THE DHEET CLUB - Premium Men\'s Streetwear',
  default_description: 'Premium streetwear for men. Oversized t-shirts, regular fit essentials, and statement typography tees. Silent by design. Dheet by nature.',
  default_image: '',
  social_links: {
    instagram: '',
    facebook: '',
    twitter: '',
    youtube: ''
  },
  organization_description: 'Premium men\'s streetwear brand focused on oversized t-shirts and statement pieces.',
  keywords: 'streetwear, t-shirts, oversized, men\'s fashion, premium clothing'
};

const SEOContext = createContext(DEFAULT_SEO);

export const SEOProvider = ({ children }) => {
  const [seoSettings, setSeoSettings] = useState(DEFAULT_SEO);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSEOSettings = async () => {
      try {
        const response = await axios.get(`${API}/seo-settings`);
        if (response.data) {
          setSeoSettings({ ...DEFAULT_SEO, ...response.data });
        }
      } catch (error) {
        console.error('Failed to fetch SEO settings:', error);
        // Use defaults
      } finally {
        setLoading(false);
      }
    };

    fetchSEOSettings();
  }, []);

  return (
    <SEOContext.Provider value={{ ...seoSettings, loading }}>
      {children}
    </SEOContext.Provider>
  );
};

export const useSEO = () => useContext(SEOContext);

export default SEOContext;
