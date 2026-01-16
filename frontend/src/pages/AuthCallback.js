import React, { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
const AuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent double processing in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const handleCallback = async () => {
      // Check for session_id in URL hash (from Emergent Auth)
      const hash = window.location.hash;
      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
      
      if (!sessionIdMatch) {
        console.error('No session_id found in URL');
        toast.error('Authentication failed');
        navigate('/auth');
        return;
      }

      const sessionId = sessionIdMatch[1];

      try {
        // Exchange session_id for user data via our backend
        const response = await axios.post(`${API}/auth/google/session`, {
          session_id: sessionId
        });

        const { token, user } = response.data;
        
        // Store token
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
        toast.success(`Welcome, ${user.name}!`);
        
        // Navigate to shop with user data to prevent auth check
        navigate('/shop', { state: { user }, replace: true });
        
        // Reload to update AuthContext
        window.location.href = '/shop';
      } catch (error) {
        console.error('Google auth error:', error);
        toast.error('Google authentication failed');
        navigate('/auth');
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-bone-white flex items-center justify-center" data-testid="auth-callback-page">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-dheet-black border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-dheet-black text-sm uppercase tracking-widest">Completing authentication...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
