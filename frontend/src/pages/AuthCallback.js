import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      
      if (!code) {
        toast.error('Authentication failed');
        navigate('/auth');
        return;
      }

      try {
        const response = await axios.get(`${API}/auth/google/callback?code=${code}`);
        const { token, user } = response.data;
        
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
        toast.success('Logged in successfully');
        navigate('/shop');
        window.location.reload();
      } catch (error) {
        console.error('Google auth error:', error);
        toast.error('Google authentication failed');
        navigate('/auth');
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-dheet-black flex items-center justify-center" data-testid="auth-callback-page">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-bone-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-bone-white text-sm uppercase tracking-widest">Completing authentication...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
