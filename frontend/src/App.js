import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Lenis from '@studio-freight/lenis';
import { Toaster } from 'sonner';
import axios from 'axios';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SEOProvider } from './context/SEOContext';
import Header from './components/Header';
import Footer from './components/Footer';
import DheetHomeV2 from './pages/DheetHomeV2';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Auth from './pages/Auth';
import AuthCallback from './pages/AuthCallback';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import Dashboard from './pages/Dashboard';
import OrderConfirmation from './pages/OrderConfirmation';
import About from './pages/About';
import Contact from './pages/Contact';
import AdminPanel from './pages/AdminPanel';
import TrackOrder from './pages/TrackOrder';
import CMSPage from './pages/CMSPage';
import { PrivacyPolicy, TermsAndConditions, ShippingPolicy, ReturnsPolicy, CancellationPolicy } from './pages/Policies';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Dynamic Favicon Loader - Fetches favicon from CMS
const DynamicFavicon = () => {
  useEffect(() => {
    const loadFavicon = async () => {
      try {
        const response = await axios.get(`${API}/favicon`);
        const faviconUrl = response.data?.favicon_url;
        if (faviconUrl) {
          // Remove existing favicons
          const existingLinks = document.querySelectorAll("link[rel*='icon']");
          existingLinks.forEach(link => link.remove());

          // Add new favicon with cache-busting
          const cacheBust = response.data?.updated_at || Date.now();
          const finalUrl = faviconUrl.includes('?') ? `${faviconUrl}&v=${cacheBust}` : `${faviconUrl}?v=${cacheBust}`;
          
          ['16x16', '32x32', '48x48'].forEach(size => {
            const link = document.createElement('link');
            link.rel = 'icon';
            link.type = 'image/png';
            link.sizes = size;
            link.href = finalUrl;
            document.head.appendChild(link);
          });

          // Apple touch icon
          const appleLink = document.createElement('link');
          appleLink.rel = 'apple-touch-icon';
          appleLink.href = finalUrl;
          document.head.appendChild(appleLink);
        }
      } catch (error) {
        console.log('Using default favicon');
      }
    };

    loadFavicon();
  }, []);

  return null;
};

// Component to detect session_id in URL hash for Google OAuth callback
function AppRouter() {
  const location = useLocation();
  const isAdminRoute = location.pathname === '/admin';
  
  // Check URL hash for session_id (from Emergent Auth)
  // This must be done synchronously during render to prevent race conditions
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  // Admin panel - no header/footer
  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminPanel />} />
      </Routes>
    );
  }

  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<DheetHomeV2 />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/track" element={<TrackOrder />} />
        <Route path="/track/:orderId" element={<TrackOrder />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/shipping" element={<ShippingPolicy />} />
        <Route path="/returns" element={<ReturnsPolicy />} />
        <Route path="/cancellation" element={<CancellationPolicy />} />
        <Route path="/page/:slug" element={<CMSPage />} />
      </Routes>
      <Footer />
    </>
  );
}

function App() {
  useEffect(() => {
    // Initialize Lenis smooth scrolling
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  return (
    <HelmetProvider>
      <SEOProvider>
        <AuthProvider>
          <CartProvider>
            <BrowserRouter>
              <DynamicFavicon />
              <div className="App bg-bone-white text-dheet-black min-h-screen font-manrope">
                <AppRouter />
                <Toaster 
                  position="bottom-right" 
                  theme="light"
                  toastOptions={{
                    style: {
                      background: '#EDE9E2',
                      color: '#0E0E0E',
                      border: '1px solid rgba(122, 122, 122, 0.2)',
                    },
                  }}
                />
              </div>
            </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </SEOProvider>
    </HelmetProvider>
  );
}

export default App;
