# Google Auth Implementation Guide

## Status: READY TO IMPLEMENT

The emergentintegrations package has been installed. Follow these steps to add Google login functionality:

## Backend Implementation

### 1. Update server.py

Add these imports at the top:
```python
from emergentintegrations.auth_v2 import AuthIntegration
```

Add after existing imports:
```python
# Initialize Emergent Auth
auth_integration = AuthIntegration()
```

Add new endpoint for Google login callback:
```python
@api_router.get("/auth/google/callback")
async def google_callback(code: str):
    try:
        # Exchange code for tokens
        user_data = await auth_integration.verify_google_token(code)
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data['email']}, {"_id": 0})
        
        if existing_user:
            # Login existing user
            token = create_jwt_token(existing_user['id'], existing_user['email'])
            return {
                "token": token,
                "user": {
                    "id": existing_user['id'],
                    "name": existing_user['name'],
                    "email": existing_user['email']
                }
            }
        else:
            # Register new user
            user_id = str(uuid.uuid4())
            user_doc = {
                "id": user_id,
                "name": user_data.get('name', user_data['email'].split('@')[0]),
                "email": user_data['email'],
                "password_hash": "",  # Google auth users don't have password
                "auth_provider": "google",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.users.insert_one(user_doc)
            token = create_jwt_token(user_id, user_data['email'])
            
            return {
                "token": token,
                "user": {
                    "id": user_id,
                    "name": user_doc['name'],
                    "email": user_data['email']
                }
            }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/auth/google/url")
async def get_google_auth_url():
    auth_url = auth_integration.get_google_auth_url(
        redirect_uri=f"{os.environ.get('FRONTEND_URL', 'http://localhost:3000')}/auth/callback"
    )
    return {"auth_url": auth_url}
```

### 2. Restart Backend
```bash
sudo supervisorctl restart backend
```

## Frontend Implementation

### 1. Update Auth.js

Add Google login button in the Auth component:

```jsx
const handleGoogleLogin = async () => {
  try {
    const response = await axios.get(`${API}/auth/google/url`);
    window.location.href = response.data.auth_url;
  } catch (error) {
    toast.error('Failed to initialize Google login');
  }
};

// Add this button in the form, after the submit button:
<div className="mt-8">
  <div className="relative">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-ash-grey/20"></div>
    </div>
    <div className="relative flex justify-center text-sm">
      <span className="px-4 bg-dheet-black text-ash-grey uppercase tracking-widest">Or</span>
    </div>
  </div>
  
  <button
    type="button"
    onClick={handleGoogleLogin}
    className="mt-8 w-full border border-ash-grey px-8 py-5 text-sm font-bold uppercase tracking-widest hover:border-bone-white hover:bg-bone-white hover:text-dheet-black transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-3"
    data-testid="google-login-button"
  >
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
    Continue with Google
  </button>
</div>
```

### 2. Create Google Callback Handler

Create `/app/frontend/src/pages/AuthCallback.js`:

```jsx
import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setToken, setUser } = useAuth();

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
        
        setToken(token);
        setUser(user);
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
        toast.success('Logged in successfully');
        navigate('/shop');
      } catch (error) {
        toast.error('Google authentication failed');
        navigate('/auth');
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-dheet-black flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bone-white mx-auto mb-4"></div>
        <p className="text-bone-white">Completing authentication...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
```

### 3. Update App.js Routes

Add the callback route:
```jsx
import AuthCallback from './pages/AuthCallback';

// In the Routes section:
<Route path="/auth/callback" element={<AuthCallback />} />
```

### 4. Update AuthContext.js

Add setToken and setUser to the context:
```jsx
return (
  <AuthContext.Provider value={{ 
    user, 
    token, 
    loading, 
    login, 
    register, 
    logout,
    setToken,
    setUser 
  }}>
    {children}
  </AuthContext.Provider>
);
```

## Testing

1. Click "Continue with Google" on the login page
2. You'll be redirected to Google's consent screen
3. After approval, you'll be redirected back to `/auth/callback`
4. The app will complete authentication and redirect to shop

## Notes

- Google Auth uses Emergent's managed OAuth credentials
- No need to create Google Cloud project
- Users authenticated via Google won't have a password in the database
- The same user can't login with both email/password and Google (email must match)
