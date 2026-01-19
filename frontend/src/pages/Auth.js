import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Default fallback logo
const DEFAULT_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

const Auth = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  useEffect(() => {
    fetchLogo();
  }, []);

  const fetchLogo = async () => {
    try {
      const response = await axios.get(`${API}/logo`);
      if (response.data?.logo_url) {
        setLogoUrl(response.data.logo_url);
      }
    } catch (error) {
      console.error('Failed to fetch logo:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
        toast.success('Welcome back');
      } else {
        await register(formData.name, formData.email, formData.password);
        toast.success('Account created successfully');
      }
      navigate('/shop');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    const redirectUrl = window.location.origin + '/auth/callback';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-bone-white flex items-center justify-center px-4 py-24 sm:py-28 md:py-32" data-testid="auth-page">
      <div className="w-full max-w-md">
        <div className="mb-8 sm:mb-12 text-center">
          <Link to="/">
            <img 
              src={BRAND_LOGO}
              alt="THE DHEET CLUB" 
              className="h-16 sm:h-20 w-auto object-contain mx-auto mb-6"
              style={{ filter: 'none' }}
            />
          </Link>
          <h1 className="font-syne font-bold text-2xl sm:text-3xl uppercase tracking-tight mb-2 text-dheet-black">
            {isLogin ? 'Welcome Back' : 'Join The Club'}
          </h1>
          <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest">Silent Power</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6" data-testid="auth-form">
          {!isLogin && (
            <div>
              <input
                type="text"
                placeholder="NAME"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required={!isLogin}
                className="w-full bg-transparent border-b border-ash-grey px-0 py-3 sm:py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-xs sm:text-sm uppercase tracking-widest text-dheet-black"
                data-testid="name-input"
              />
            </div>
          )}

          <div>
            <input
              type="email"
              placeholder="EMAIL"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              className="w-full bg-transparent border-b border-ash-grey px-0 py-3 sm:py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-xs sm:text-sm uppercase tracking-widest text-dheet-black"
              data-testid="email-input"
            />
          </div>

          <div>
            <input
              type="password"
              placeholder="PASSWORD"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              className="w-full bg-transparent border-b border-ash-grey px-0 py-3 sm:py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-xs sm:text-sm uppercase tracking-widest text-dheet-black"
              data-testid="password-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-dheet-black text-bone-white px-6 sm:px-8 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50"
            data-testid="submit-button"
          >
            {loading ? 'Loading...' : (isLogin ? 'Login' : 'Register')}
          </button>
        </form>

        {/* Google Sign In */}
        <div className="mt-6 sm:mt-8">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-ash-grey/20"></div>
            </div>
            <div className="relative flex justify-center text-xs sm:text-sm">
              <span className="px-4 bg-bone-white text-ash-grey uppercase tracking-widest">Or</span>
            </div>
          </div>
          
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="mt-6 sm:mt-8 w-full border border-ash-grey text-dheet-black px-6 sm:px-8 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:border-dheet-black hover:bg-dheet-black hover:text-bone-white transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-2 sm:gap-3"
            data-testid="google-login-button"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span className="whitespace-nowrap">Continue with Google</span>
          </button>
        </div>

        <div className="mt-6 sm:mt-8 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setFormData({ name: '', email: '', password: '' });
            }}
            className="text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors uppercase tracking-widest"
            data-testid="toggle-auth-mode"
          >
            {isLogin ? 'Need an account? Register' : 'Already have an account? Login'}
          </button>
        </div>

        <div className="mt-4 sm:mt-8 text-center">
          <Link to="/" className="text-xs sm:text-sm text-ash-grey hover:text-dheet-black transition-colors uppercase tracking-widest">
            Continue as Guest
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Auth;
