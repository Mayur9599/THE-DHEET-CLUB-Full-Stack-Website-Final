import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Auth = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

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

  const handleGoogleLogin = async () => {
    try {
      const response = await axios.get(`${API}/auth/google/url`);
      window.location.href = response.data.auth_url;
    } catch (error) {
      toast.error('Failed to initialize Google login');
    }
  };

  return (
    <div className="min-h-screen bg-dheet-black flex items-center justify-center px-4 py-32" data-testid="auth-page">
      <div className="w-full max-w-md">
        <div className="mb-12 text-center">
          <Link to="/">
            <img 
              src="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/s1i9g0hv_UPSCALED%20ICON.png" 
              alt="THE DHEET CLUB" 
              className="h-16 w-16 object-contain mx-auto mb-6"
            />
          </Link>
          <h1 className="font-syne font-bold text-3xl uppercase tracking-tight mb-2">
            {isLogin ? 'Welcome Back' : 'Join The Club'}
          </h1>
          <p className="text-sm text-ash-grey uppercase tracking-widest">Silent Power</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" data-testid="auth-form">
          {!isLogin && (
            <div>
              <input
                type="text"
                placeholder="NAME"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required={!isLogin}
                className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest"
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
              className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest"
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
              className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest"
              data-testid="password-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-bone-white text-dheet-black px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95 disabled:opacity-50"
            data-testid="submit-button"
          >
            {loading ? 'Loading...' : (isLogin ? 'Login' : 'Register')}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setFormData({ name: '', email: '', password: '' });
            }}
            className="text-sm text-ash-grey hover:text-bone-white transition-colors uppercase tracking-widest"
            data-testid="toggle-auth-mode"
          >
            {isLogin ? 'Need an account? Register' : 'Already have an account? Login'}
          </button>
        </div>

        <div className="mt-8 text-center">
          <Link to="/" className="text-sm text-ash-grey hover:text-bone-white transition-colors uppercase tracking-widest">
            Continue as Guest
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Auth;