from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, UploadFile, File, Form, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field, validator
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import json
import asyncio
import resend
import razorpay
import base64
import httpx
import re
import html
import secrets
import pyotp
import hashlib
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from collections import defaultdict
import time
from PIL import Image
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config - JWT_SECRET must be set in .env for consistent token validation
JWT_SECRET = os.environ.get('JWT_SECRET')
if not JWT_SECRET:
    raise ValueError("JWT_SECRET environment variable must be set")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 30
ADMIN_SESSION_TIMEOUT_MINUTES = 60  # Auto-logout after 60 mins inactivity

# Admin Config - ADMIN_PASSWORD must be set in .env
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD')
if not ADMIN_PASSWORD:
    raise ValueError("ADMIN_PASSWORD environment variable must be set")

# ============= SECURITY: Rate Limiting =============
class RateLimiter:
    def __init__(self):
        self.requests = defaultdict(list)
        self.blocked_ips = {}
        
    def is_rate_limited(self, ip: str, endpoint: str, max_requests: int = 60, window_seconds: int = 60) -> bool:
        key = f"{ip}:{endpoint}"
        now = time.time()
        
        # Check if IP is blocked
        if ip in self.blocked_ips and self.blocked_ips[ip] > now:
            return True
            
        # Clean old requests
        self.requests[key] = [t for t in self.requests[key] if t > now - window_seconds]
        
        # Check rate limit
        if len(self.requests[key]) >= max_requests:
            return True
            
        self.requests[key].append(now)
        return False
    
    def block_ip(self, ip: str, duration_seconds: int = 900):
        """Block IP for specified duration (default 15 mins)"""
        self.blocked_ips[ip] = time.time() + duration_seconds
        
    def unblock_ip(self, ip: str):
        if ip in self.blocked_ips:
            del self.blocked_ips[ip]

rate_limiter = RateLimiter()

# ============= SECURITY: Login Attempt Tracking =============
class LoginAttemptTracker:
    def __init__(self):
        self.attempts = defaultdict(list)
        self.lockouts = {}
        self.max_attempts = 5
        self.lockout_duration = 900  # 15 minutes
        self.attempt_window = 300  # 5 minutes
        
    def record_attempt(self, identifier: str, success: bool) -> dict:
        now = time.time()
        
        # Check if locked out
        if identifier in self.lockouts and self.lockouts[identifier] > now:
            remaining = int(self.lockouts[identifier] - now)
            return {"locked": True, "remaining_seconds": remaining}
        
        if success:
            # Clear attempts on success
            self.attempts[identifier] = []
            if identifier in self.lockouts:
                del self.lockouts[identifier]
            return {"locked": False}
        
        # Record failed attempt
        self.attempts[identifier] = [t for t in self.attempts[identifier] if t > now - self.attempt_window]
        self.attempts[identifier].append(now)
        
        # Check if should lock
        if len(self.attempts[identifier]) >= self.max_attempts:
            self.lockouts[identifier] = now + self.lockout_duration
            return {"locked": True, "remaining_seconds": self.lockout_duration}
            
        return {
            "locked": False, 
            "attempts_remaining": self.max_attempts - len(self.attempts[identifier])
        }
    
    def is_locked(self, identifier: str) -> tuple:
        now = time.time()
        if identifier in self.lockouts and self.lockouts[identifier] > now:
            return True, int(self.lockouts[identifier] - now)
        return False, 0

login_tracker = LoginAttemptTracker()

# ============= SECURITY: Input Sanitization =============
def sanitize_input(value: Any) -> Any:
    """Sanitize input to prevent XSS and injection attacks"""
    if value is None:
        return None
    if isinstance(value, str):
        # Remove potential script tags and HTML
        value = html.escape(value)
        # Remove potential MongoDB injection
        value = re.sub(r'\$', '', value)
        # Remove potential SQL-like patterns
        value = re.sub(r"(--|;|'|\"|\b(OR|AND|DROP|DELETE|INSERT|UPDATE|SELECT|UNION)\b)", '', value, flags=re.IGNORECASE)
        return value.strip()
    if isinstance(value, dict):
        return {k: sanitize_input(v) for k, v in value.items()}
    if isinstance(value, list):
        return [sanitize_input(v) for v in value]
    return value

def validate_email_format(email: str) -> bool:
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def validate_password_strength(password: str) -> tuple:
    """Validate password strength - returns (is_valid, message)"""
    if len(password) < 8:
        return False, "Password must be at least 8 characters"
    if not re.search(r'[A-Z]', password):
        return False, "Password must contain at least one uppercase letter"
    if not re.search(r'[a-z]', password):
        return False, "Password must contain at least one lowercase letter"
    if not re.search(r'\d', password):
        return False, "Password must contain at least one number"
    return True, "Password is strong"

# ============= SECURITY: 2FA Support =============
def generate_2fa_secret() -> str:
    """Generate a new 2FA secret"""
    return pyotp.random_base32()

def verify_2fa_token(secret: str, token: str) -> bool:
    """Verify a 2FA token"""
    totp = pyotp.TOTP(secret)
    return totp.verify(token, valid_window=1)

def get_2fa_provisioning_uri(secret: str, email: str) -> str:
    """Get provisioning URI for authenticator app"""
    totp = pyotp.TOTP(secret)
    return totp.provisioning_uri(name=email, issuer_name="The Dheet Club")

# ============= SECURITY: Security Headers Middleware =============
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        # Security Headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        
        # Content Security Policy
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: https: blob:; "
            "connect-src 'self' https:; "
            "frame-ancestors 'none';"
        )
        
        return response

# ============= SECURITY: Rate Limiting Middleware =============
class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        endpoint = request.url.path
        
        # Stricter limits for sensitive endpoints
        if "/login" in endpoint or "/register" in endpoint or "/admin" in endpoint:
            max_requests, window = 10, 60  # 10 requests per minute
        elif "/api/" in endpoint:
            max_requests, window = 100, 60  # 100 requests per minute
        else:
            max_requests, window = 200, 60  # 200 requests per minute
            
        if rate_limiter.is_rate_limited(client_ip, endpoint, max_requests, window):
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please try again later."}
            )
            
        response = await call_next(request)
        return response

# Admin Roles
ADMIN_ROLES = {
    "super_admin": {"name": "Super Admin", "permissions": ["all"]},
    "order_manager": {"name": "Order Manager", "permissions": ["orders", "returns", "dashboard"]},
    "product_manager": {"name": "Product Manager", "permissions": ["products", "categories", "dashboard"]},
    "content_manager": {"name": "Content Manager", "permissions": ["cms", "settings", "dashboard"]}
}

# Resend Config
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Razorpay Config
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# APScheduler for background tasks
scheduler = AsyncIOScheduler()

# Create the main app
app = FastAPI(title="THE DHEET CLUB API", version="3.0")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============= Health Check Endpoint =============
@api_router.get("/health")
async def health_check():
    """Health check endpoint for deployment monitoring"""
    try:
        # Check MongoDB connection
        await db.command("ping")
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"
    
    return {
        "status": "healthy",
        "service": "THE DHEET CLUB API",
        "version": "1.0.0",
        "database": db_status,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

# Load products from JSON file (initial seed data)
PRODUCTS_FILE = ROOT_DIR / 'data' / 'products.json'
with open(PRODUCTS_FILE, 'r') as f:
    PRODUCTS_DATA = json.load(f)

# ============= Pydantic Models =============

# User Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class CartItem(BaseModel):
    product_id: str
    size: str
    quantity: int

class WishlistItem(BaseModel):
    product_id: str

class Address(BaseModel):
    full_name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = ""
    city: str
    state: str
    pincode: str
    is_default: bool = False

class CouponApply(BaseModel):
    coupon_code: Optional[str] = None
    code: Optional[str] = None
    cart_total: int

class OrderCreate(BaseModel):
    items: List[Dict[str, Any]]
    address: Dict[str, Any]
    total_amount: int
    discount_amount: int = 0
    coupon_code: Optional[str] = None
    payment_method: str = "prepaid"

class ContactMessage(BaseModel):
    name: str
    email: EmailStr
    message: str

# Admin Models
class AdminLogin(BaseModel):
    password: str

# Enhanced Product Model with all fields
class ProductCreate(BaseModel):
    name: str
    collection: str = ""
    category: str = "Oversized T-Shirts"  # Primary category (backward compatible)
    categories: List[str] = []  # Multiple categories support
    collections: List[str] = []  # Multiple collections
    fit_type: str = "Oversized"
    price: int
    mrp: Optional[int] = None
    sale_price: Optional[int] = None
    description: str = ""
    fabric: str = ""
    gsm: Optional[int] = None  # GSM for fabric weight
    fit: str = ""
    philosophy: str = ""
    care: str = ""
    sizes: List[str] = ["S", "M", "L", "XL", "XXL"]
    stock: Dict[str, int] = {}  # Legacy: Simple stock by size
    low_stock_threshold: int = 5  # Warning when stock falls below
    images: List[str] = []
    # Enhanced color variants with stock per size/color
    # Structure: [{name: "Black", hex: "#000000", images: [], stock: {S: 5, M: 10, ...}}]
    color_variants: List[Dict[str, Any]] = []
    featured: bool = False
    bestseller: bool = False
    limited: bool = False
    new_arrival: bool = False
    status: str = "active"  # active, out_of_stock, hidden
    sku: Optional[str] = None
    type: str = ""
    # SEO fields
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    slug: Optional[str] = None
    # Tax & shipping
    taxable: bool = True
    tax_rate: float = 18.0  # GST percentage
    free_shipping: bool = False
    weight: Optional[float] = None  # in grams

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    collection: Optional[str] = None
    category: Optional[str] = None
    categories: Optional[List[str]] = None  # Multiple categories support
    collections: Optional[List[str]] = None
    fit_type: Optional[str] = None
    price: Optional[int] = None
    mrp: Optional[int] = None
    sale_price: Optional[int] = None
    description: Optional[str] = None
    fabric: Optional[str] = None
    gsm: Optional[int] = None
    fit: Optional[str] = None
    philosophy: Optional[str] = None
    care: Optional[str] = None
    sizes: Optional[List[str]] = None
    stock: Optional[Dict[str, int]] = None
    low_stock_threshold: Optional[int] = None
    images: Optional[List[str]] = None
    color_variants: Optional[List[Dict[str, Any]]] = None  # Enhanced with stock per color/size
    featured: Optional[bool] = None
    bestseller: Optional[bool] = None
    limited: Optional[bool] = None
    new_arrival: Optional[bool] = None
    status: Optional[str] = None
    sku: Optional[str] = None
    type: Optional[str] = None
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    slug: Optional[str] = None
    taxable: Optional[bool] = None
    tax_rate: Optional[float] = None
    free_shipping: Optional[bool] = None
    weight: Optional[float] = None

# Category Model
class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: str = ""
    image: str = ""
    is_active: bool = True
    display_order: int = 0
    default_sizes: List[str] = ["S", "M", "L", "XL", "XXL"]

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    image: Optional[str] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None
    default_sizes: Optional[List[str]] = None

# Collection Model (separate from categories)
class CollectionCreate(BaseModel):
    name: str
    slug: str
    description: str = ""
    image: str = ""
    is_active: bool = True
    display_order: int = 0
    type: str = "manual"  # manual, auto (bestsellers, new arrivals)
    auto_rules: Dict[str, Any] = {}  # For auto collections

class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    image: Optional[str] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None
    type: Optional[str] = None
    auto_rules: Optional[Dict[str, Any]] = None

# Size Management Model
class SizeCreate(BaseModel):
    name: str  # e.g., "S", "M", "L", "XL", "XXL", "3XL"
    label: str  # Display label e.g., "Small", "Medium"
    display_order: int = 0
    is_active: bool = True
    measurements: Dict[str, Any] = {}  # {chest: "38", length: "27", etc.}

class SizeUpdate(BaseModel):
    name: Optional[str] = None
    label: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None
    measurements: Optional[Dict[str, Any]] = None

# Brand/Contact Settings Model
class ContactDetail(BaseModel):
    type: str  # phone, whatsapp, email, instagram, facebook
    value: str
    label: str = ""  # e.g., "Customer Support", "Orders"
    is_visible: bool = True
    display_order: int = 0

class BrandAddress(BaseModel):
    type: str  # brand, warehouse, return
    label: str
    address_line1: str
    address_line2: str = ""
    city: str
    state: str
    pincode: str
    country: str = "India"
    is_visible: bool = True

class BrandSettingsUpdate(BaseModel):
    brand_name: Optional[str] = None
    tagline: Optional[str] = None
    logo_url: Optional[str] = None
    favicon_url: Optional[str] = None
    contact_details: Optional[List[Dict[str, Any]]] = None
    addresses: Optional[List[Dict[str, Any]]] = None
    social_links: Optional[Dict[str, str]] = None
    business_hours: Optional[str] = None
    support_email: Optional[str] = None
    support_phone: Optional[str] = None

# Order & Return Models
class OrderStatusUpdate(BaseModel):
    status: str
    tracking_number: Optional[str] = None
    courier: Optional[str] = None
    notes: Optional[str] = None

class ReturnRequest(BaseModel):
    order_id: str
    reason: str
    images: List[str] = []

class ReturnStatusUpdate(BaseModel):
    status: str
    admin_notes: Optional[str] = None
    refund_amount: Optional[int] = None
    restore_stock: bool = True  # Auto-restore stock on approval

class DeliveryPartnerCreate(BaseModel):
    name: str
    code: Optional[str] = ""
    delivery_type: str = "standard"  # standard, express, same_day
    base_rate: float = 0
    per_kg_rate: float = 0
    cod_available: bool = True
    cod_charges: float = 0
    default_eta_days: int = 5
    supported_pincodes: str = ""  # comma-separated or ranges
    tracking_url_template: str = ""
    is_active: bool = True
    priority: int = 1

class DeliverySettings(BaseModel):
    default_priority: str = "cheapest"  # cheapest, fastest, manual
    show_comparison: bool = True
    allow_customer_selection: bool = True
    fallback_enabled: bool = True

# CMS Models
class CMSPage(BaseModel):
    slug: str
    title: str
    content: str
    meta_title: Optional[str] = ""
    meta_description: Optional[str] = ""
    is_published: bool = True
    show_in_footer: bool = True
    footer_section: Optional[str] = "legal"  # "quick_links" or "legal"

class Banner(BaseModel):
    title: str
    subtitle: Optional[str] = ""
    image_url: str
    cta_text: Optional[str] = ""
    cta_link: Optional[str] = ""
    is_active: bool = True
    display_order: int = 0
    mobile_image_url: Optional[str] = ""

class SaleSettings(BaseModel):
    sale_enabled: bool = False
    sale_title: str = "SALE"
    sale_badge_text: str = "SALE"
    default_discount_type: str = "percentage"  # percentage, flat
    default_discount_value: float = 0
    sale_start_date: Optional[str] = None
    sale_end_date: Optional[str] = None

class HeroSEO(BaseModel):
    h1_text: str = "PREMIUM T-SHIRTS FOR MEN"
    h2_text: str = "Silent by design. Dheet by nature."
    seo_paragraph: str = ""
    show_on_desktop: bool = True
    show_on_mobile: bool = True
    linked_categories: List[str] = []

class StoreSettings(BaseModel):
    store_name: str = "THE DHEET CLUB"
    cod_enabled: bool = True
    cod_fee: int = 150
    store_paused: bool = False
    min_order_amount: int = 0
    low_stock_threshold: int = 5  # Global default
    enable_reviews: bool = True
    enable_wishlist: bool = True

# Coupon Model
class CouponCreate(BaseModel):
    code: str
    discount_type: str = "percentage"  # percentage, flat
    discount_value: int
    min_cart_value: int = 0
    max_discount_cap: Optional[int] = None  # Maximum discount amount for percentage coupons
    max_uses: Optional[int] = None  # Total usage limit
    max_uses_per_user: Optional[int] = None  # Per customer limit
    used_count: int = 0
    is_active: bool = True
    valid_from: Optional[str] = None  # ISO datetime string
    valid_until: Optional[str] = None  # ISO datetime string
    first_order_only: bool = False  # Only for first-time customers
    one_per_order: bool = True  # Cannot stack with other coupons
    apply_before_tax: bool = True  # Apply discount before or after tax
    description: str = ""  # Admin notes/description
    auto_generated: bool = False  # Was this auto-generated

class CouponUpdate(BaseModel):
    code: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[int] = None
    min_cart_value: Optional[int] = None
    max_discount_cap: Optional[int] = None
    max_uses: Optional[int] = None
    max_uses_per_user: Optional[int] = None
    is_active: Optional[bool] = None
    valid_from: Optional[str] = None
    valid_until: Optional[str] = None
    first_order_only: Optional[bool] = None
    one_per_order: Optional[bool] = None
    apply_before_tax: Optional[bool] = None
    description: Optional[str] = None

class CouponValidateRequest(BaseModel):
    code: str
    cart_total: int
    user_id: Optional[str] = None

# ============= Auth Helper Functions =============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_jwt_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    payload = decode_jwt_token(credentials.credentials)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def create_admin_token(extra_data: dict = None):
    payload = {
        "role": "admin",
        "exp": datetime.now(timezone.utc) + timedelta(hours=24)
    }
    if extra_data:
        payload.update(extra_data)
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_admin_token(token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload if payload.get("role") in ["admin", "super_admin", "order_manager", "product_manager", "content_manager"] else None
    except:
        return None

async def get_admin_user(authorization: str = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Admin authentication required")
    token = authorization.replace("Bearer ", "")
    payload = verify_admin_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired admin token")
    return payload

# ============= User Auth Endpoints =============
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_jwt_token(user_id, user_data.email)
    return {"token": token, "user": {"id": user_id, "name": user_data.name, "email": user_data.email}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not user.get('password_hash'):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_jwt_token(user['id'], user['email'])
    return {"token": token, "user": {"id": user['id'], "name": user['name'], "email": user['email']}}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# ============= Google Auth =============
class GoogleSessionRequest(BaseModel):
    session_id: str

@api_router.post("/auth/google/session")
async def google_session_exchange(request: GoogleSessionRequest):
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": request.session_id},
                timeout=10.0
            )
            if response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            user_data = response.json()
        
        existing_user = await db.users.find_one({"email": user_data['email']}, {"_id": 0})
        
        if existing_user:
            await db.users.update_one(
                {"email": user_data['email']},
                {"$set": {"name": user_data.get('name', existing_user['name']), "last_login": datetime.now(timezone.utc).isoformat()}}
            )
            token = create_jwt_token(existing_user['id'], existing_user['email'])
            return {"token": token, "user": {"id": existing_user['id'], "name": user_data.get('name', existing_user['name']), "email": existing_user['email']}}
        else:
            user_id = str(uuid.uuid4())
            user_doc = {
                "id": user_id,
                "name": user_data.get('name', user_data['email'].split('@')[0]),
                "email": user_data['email'],
                "password_hash": "",
                "auth_provider": "google",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(user_doc)
            token = create_jwt_token(user_id, user_data['email'])
            return {"token": token, "user": {"id": user_id, "name": user_doc['name'], "email": user_data['email']}}
    except httpx.HTTPError as e:
        raise HTTPException(status_code=503, detail="Authentication service unavailable")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# ============= Product Endpoints =============
@api_router.get("/products")
async def get_products(
    collection: Optional[str] = None,
    category: Optional[str] = None,
    featured: Optional[bool] = None,
    bestseller: Optional[bool] = None,
    limited: Optional[bool] = None,
    new_arrival: Optional[bool] = None
):
    db_products = await db.products.find({}, {"_id": 0}).to_list(1000)
    products = db_products if db_products else PRODUCTS_DATA.copy()
    
    # Filter out hidden products for public API
    products = [p for p in products if p.get('status', 'active') != 'hidden']
    
    if collection:
        products = [p for p in products if p.get('collection') == collection or collection in p.get('collections', [])]
    if category:
        # Support multi-category: check both single category field and categories array
        products = [p for p in products if 
                   p.get('category') == category or 
                   p.get('collection') == category or
                   category in p.get('categories', [])]
    if featured is not None:
        products = [p for p in products if p.get('featured') == featured]
    if bestseller is not None:
        products = [p for p in products if p.get('bestseller') == bestseller]
    if limited is not None:
        products = [p for p in products if p.get('limited') == limited]
    if new_arrival is not None:
        products = [p for p in products if p.get('new_arrival') == new_arrival]
    
    return products

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        product = next((p for p in PRODUCTS_DATA if p['id'] == product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

# ============= Global Search API =============
@api_router.get("/search")
async def global_search(q: str = "", limit: int = 20):
    """Global search across products, categories, collections, and CMS pages"""
    if not q or len(q) < 2:
        return {"products": [], "categories": [], "collections": [], "pages": []}
    
    query = q.lower().strip()
    results = {"products": [], "categories": [], "collections": [], "pages": []}
    
    # Search Products (name, description, tags, SKU)
    products = await db.products.find({"status": {"$ne": "hidden"}}, {"_id": 0}).to_list(500)
    for p in products:
        name = p.get('name', '').lower()
        desc = p.get('description', '').lower()
        tags = ' '.join(p.get('tags', [])).lower()
        sku = p.get('sku', '').lower()
        collection = p.get('collection', '').lower()
        category = p.get('category', '').lower()
        
        if query in name or query in desc or query in tags or query in sku or query in collection or query in category:
            results["products"].append({
                "id": p['id'],
                "name": p['name'],
                "price": p.get('price', 0),
                "sale_price": p.get('sale_price'),
                "image": p.get('images', [''])[0],
                "collection": p.get('collection', ''),
                "category": p.get('category', '')
            })
            if len(results["products"]) >= limit:
                break
    
    # Search Categories
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    for c in categories:
        name = c.get('name', '').lower()
        desc = c.get('description', '').lower()
        if query in name or query in desc:
            results["categories"].append({
                "id": c.get('id', c.get('slug', '')),
                "name": c['name'],
                "slug": c.get('slug', ''),
                "image": c.get('image', '')
            })
    
    # Search Collections
    collections = await db.collections.find({"is_active": True}, {"_id": 0}).to_list(50)
    for col in collections:
        name = col.get('name', '').lower()
        desc = col.get('description', '').lower()
        if query in name or query in desc:
            results["collections"].append({
                "id": col.get('id', col.get('slug', '')),
                "name": col['name'],
                "slug": col.get('slug', ''),
                "image": col.get('image', '')
            })
    
    # Search CMS Pages
    pages = await db.cms_pages.find({"is_published": True}, {"_id": 0}).to_list(50)
    for page in pages:
        title = page.get('title', '').lower()
        content = page.get('content', '').lower()
        if query in title or query in content:
            results["pages"].append({
                "id": page.get('id', ''),
                "title": page['title'],
                "slug": page.get('slug', '')
            })
    
    return results

@api_router.get("/search/suggestions")
async def search_suggestions(q: str = ""):
    """Get quick search suggestions for autocomplete"""
    if not q or len(q) < 2:
        return []
    
    query = q.lower().strip()
    suggestions = []
    
    # Get product name suggestions
    products = await db.products.find(
        {"status": {"$ne": "hidden"}, "name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1, "id": 1, "images": 1}
    ).limit(5).to_list(5)
    
    for p in products:
        suggestions.append({
            "type": "product",
            "text": p['name'],
            "id": p['id'],
            "image": p.get('images', [''])[0],
            "url": f"/product/{p['id']}"
        })
    
    # Get category suggestions
    categories = await db.categories.find(
        {"name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1, "slug": 1}
    ).limit(3).to_list(3)
    
    for c in categories:
        suggestions.append({
            "type": "category",
            "text": c['name'],
            "url": f"/shop?category={c.get('slug', c['name'].lower())}"
        })
    
    # Get collection suggestions
    collections = await db.collections.find(
        {"is_active": True, "name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1, "slug": 1}
    ).limit(3).to_list(3)
    
    for col in collections:
        suggestions.append({
            "type": "collection",
            "text": col['name'],
            "url": f"/shop?collection={col.get('slug', col['name'].lower())}"
        })
    
    return suggestions[:10]

# Admin Search
@api_router.get("/admin/search")
async def admin_search(q: str = "", admin: dict = Depends(get_admin_user)):
    """Admin global search across all entities"""
    if not q or len(q) < 2:
        return {"products": [], "orders": [], "customers": [], "pages": []}
    
    query = q.lower().strip()
    results = {"products": [], "orders": [], "customers": [], "pages": []}
    
    # Search Products
    products = await db.products.find({}, {"_id": 0}).to_list(100)
    for p in products:
        if query in p.get('name', '').lower() or query in p.get('sku', '').lower() or query in p.get('id', '').lower():
            results["products"].append({"id": p['id'], "name": p['name'], "sku": p.get('sku', ''), "status": p.get('status', 'active')})
            if len(results["products"]) >= 10:
                break
    
    # Search Orders
    orders = await db.orders.find({}, {"_id": 0}).to_list(500)
    for o in orders:
        order_id = o.get('id', '').lower()
        customer_name = o.get('address', {}).get('full_name', '').lower()
        customer_email = o.get('user_email', '').lower()
        if query in order_id or query in customer_name or query in customer_email:
            results["orders"].append({"id": o['id'], "customer": o.get('address', {}).get('full_name', ''), "total": o.get('total_amount', 0), "status": o.get('status', '')})
            if len(results["orders"]) >= 10:
                break
    
    # Search Customers
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(500)
    for u in users:
        if query in u.get('name', '').lower() or query in u.get('email', '').lower():
            results["customers"].append({"id": u.get('id', ''), "name": u.get('name', ''), "email": u.get('email', '')})
            if len(results["customers"]) >= 10:
                break
    
    # Search CMS Pages
    pages = await db.cms_pages.find({}, {"_id": 0}).to_list(50)
    for page in pages:
        if query in page.get('title', '').lower() or query in page.get('slug', '').lower():
            results["pages"].append({"id": page.get('id', ''), "title": page['title'], "slug": page.get('slug', '')})
    
    return results

@api_router.get("/collections")
async def get_collections():
    db_products = await db.products.find({"status": {"$ne": "hidden"}}, {"_id": 0, "collection": 1}).to_list(1000)
    if db_products:
        collections = list(set(p.get('collection', '') for p in db_products if p.get('collection')))
    else:
        collections = list(set(p['collection'] for p in PRODUCTS_DATA))
    return collections

# ============= Admin Authentication =============
@api_router.post("/admin/login")
async def admin_login(credentials: AdminLogin, request: Request):
    """Secure admin login with rate limiting, lockout protection, and optional 2FA"""
    client_ip = request.client.host if request.client else "unknown"
    login_identifier = f"admin:{client_ip}"
    
    # Check if locked out
    is_locked, remaining = login_tracker.is_locked(login_identifier)
    if is_locked:
        raise HTTPException(
            status_code=429, 
            detail=f"Account temporarily locked. Try again in {remaining} seconds."
        )
    
    # Sanitize input
    password = sanitize_input(credentials.password)
    tfa_token = sanitize_input(getattr(credentials, 'tfa_token', None))
    
    # Check for admin users in database first
    admin_user = await db.admin_users.find_one({"email": password}, {"_id": 0})
    login_success = False
    admin_email = "super_admin"
    admin_role = "super_admin"
    
    if admin_user:
        # Verify password hash
        if bcrypt.checkpw(password.encode(), admin_user.get("password_hash", "").encode()):
            login_success = True
            admin_email = admin_user["email"]
            admin_role = admin_user.get("role", "super_admin")
    elif password == ADMIN_PASSWORD:
        # Fallback to environment password (super admin)
        login_success = True
    
    # Record attempt
    attempt_result = login_tracker.record_attempt(login_identifier, login_success)
    
    if not login_success:
        if attempt_result.get("locked"):
            # Block IP if too many attempts
            rate_limiter.block_ip(client_ip, 900)
            await db.blocked_ips.update_one(
                {"ip": client_ip},
                {"$set": {"blocked_at": datetime.now(timezone.utc).isoformat(), "reason": "Too many failed login attempts"}},
                upsert=True
            )
            await log_admin_activity("system", "security_lockout", f"IP {client_ip} locked out after failed attempts")
            raise HTTPException(
                status_code=429, 
                detail=f"Too many failed attempts. Account locked for 15 minutes."
            )
        raise HTTPException(
            status_code=401, 
            detail=f"Invalid credentials. {attempt_result.get('attempts_remaining', 0)} attempts remaining."
        )
    
    # Check if 2FA is required
    tfa_record = await db.admin_2fa.find_one({"email": admin_email, "enabled": True})
    if tfa_record:
        if not tfa_token:
            return {
                "requires_2fa": True,
                "message": "2FA token required"
            }
        if not verify_2fa_token(tfa_record["secret"], tfa_token):
            raise HTTPException(status_code=401, detail="Invalid 2FA token")
    
    # Generate token with session timeout
    token = create_admin_token({
        "email": admin_email, 
        "role": admin_role,
        "last_activity": datetime.now(timezone.utc).isoformat()
    })
    
    await log_admin_activity(admin_email, "login", f"Admin logged in from IP: {client_ip}")
    return {
        "token": token, 
        "message": "Admin login successful", 
        "role": admin_role,
        "session_timeout_minutes": ADMIN_SESSION_TIMEOUT_MINUTES
    }

@api_router.get("/admin/verify")
async def verify_admin(admin: dict = Depends(get_admin_user)):
    return {"valid": True, "role": admin.get("role", "super_admin")}

# Admin Password Reset
@api_router.post("/admin/reset-password-request")
async def request_password_reset(data: Dict[str, str]):
    """Request admin password reset - generates a reset token"""
    email = data.get("email", "")
    if not email:
        raise HTTPException(status_code=400, detail="Email required")
    
    # Generate reset token
    reset_token = str(uuid.uuid4())
    expires = datetime.now(timezone.utc) + timedelta(hours=1)
    
    await db.password_resets.update_one(
        {"email": email},
        {"$set": {"token": reset_token, "expires": expires.isoformat(), "used": False}},
        upsert=True
    )
    
    # In production, send email with reset link
    # For now, return the token (for testing)
    return {"message": "Reset link generated", "reset_token": reset_token, "note": "In production, this would be emailed"}

@api_router.post("/admin/reset-password")
async def reset_admin_password(data: Dict[str, str]):
    """Reset admin password using token"""
    token = data.get("token", "")
    new_password = data.get("new_password", "")
    
    if not token or not new_password:
        raise HTTPException(status_code=400, detail="Token and new password required")
    
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    # Find reset request
    reset_req = await db.password_resets.find_one({"token": token, "used": False}, {"_id": 0})
    if not reset_req:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # Check expiry
    if datetime.fromisoformat(reset_req["expires"]) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    # Update the master admin password in settings
    password_hash = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt()).decode()
    await db.settings.update_one(
        {"type": "admin_auth"},
        {"$set": {"master_password": new_password, "password_hash": password_hash, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    # Mark token as used
    await db.password_resets.update_one({"token": token}, {"$set": {"used": True}})
    
    await log_admin_activity("system", "password_reset", "Admin password was reset")
    return {"message": "Password reset successfully"}

@api_router.get("/admin/current-password")
async def get_current_admin_password(admin: dict = Depends(get_admin_user)):
    """Get current admin password (super admin only)"""
    if admin.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admin can view password")
    
    settings = await db.settings.find_one({"type": "admin_auth"}, {"_id": 0})
    current_password = settings.get("master_password") if settings else ADMIN_PASSWORD
    return {"current_password": current_password}

@api_router.put("/admin/change-password")
async def change_admin_password(data: Dict[str, str], admin: dict = Depends(get_admin_user)):
    """Change admin password directly (requires current password)"""
    current = data.get("current_password", "")
    new_password = data.get("new_password", "")
    
    if not current or not new_password:
        raise HTTPException(status_code=400, detail="Current and new password required")
    
    # Verify current password
    settings = await db.settings.find_one({"type": "admin_auth"}, {"_id": 0})
    actual_password = settings.get("master_password") if settings else ADMIN_PASSWORD
    
    if current != actual_password:
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    # Update password
    password_hash = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt()).decode()
    await db.settings.update_one(
        {"type": "admin_auth"},
        {"$set": {"master_password": new_password, "password_hash": password_hash, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    await log_admin_activity(admin.get("email", "super_admin"), "password_change", "Admin password was changed")
    return {"message": "Password changed successfully"}

# Activity Logging Helper
async def log_admin_activity(user: str, action: str, details: str, metadata: dict = None):
    """Log admin activity for audit trail"""
    await db.activity_logs.insert_one({
        "id": f"log_{uuid.uuid4().hex[:12]}",
        "user": user,
        "action": action,
        "details": details,
        "metadata": metadata or {},
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ip_address": None  # Can be added from request headers
    })

@api_router.get("/admin/activity-logs")
async def get_activity_logs(admin: dict = Depends(get_admin_user), limit: int = 100, action: str = None):
    """Get admin activity logs"""
    query = {}
    if action:
        query["action"] = action
    
    logs = await db.activity_logs.find(query, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)
    return logs

@api_router.get("/admin/activity-logs/summary")
async def get_activity_summary(admin: dict = Depends(get_admin_user)):
    """Get activity summary for dashboard"""
    # Get counts by action type
    pipeline = [
        {"$group": {"_id": "$action", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    action_counts = await db.activity_logs.aggregate(pipeline).to_list(50)
    
    # Get recent activity
    recent = await db.activity_logs.find({}, {"_id": 0}).sort("timestamp", -1).limit(10).to_list(10)
    
    # Get today's count
    today = datetime.now(timezone.utc).date().isoformat()
    today_count = await db.activity_logs.count_documents({"timestamp": {"$gte": today}})
    
    return {
        "action_counts": {item["_id"]: item["count"] for item in action_counts},
        "recent_activity": recent,
        "today_count": today_count
    }

# ============= Admin User Management (RBAC) =============
@api_router.get("/admin/users")
async def get_admin_users(admin: dict = Depends(get_admin_user)):
    """Get all admin users"""
    if admin.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admin can manage users")
    
    users = await db.admin_users.find({}, {"_id": 0, "password_hash": 0}).to_list(100)
    return users

@api_router.post("/admin/users")
async def create_admin_user(user_data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a new admin user"""
    if admin.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admin can create users")
    
    email = user_data.get("email")
    password = user_data.get("password")
    role = user_data.get("role", "order_manager")
    name = user_data.get("name", "")
    
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password required")
    
    # Check if user exists
    existing = await db.admin_users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    
    new_user = {
        "id": f"admin_{uuid.uuid4().hex[:8]}",
        "email": email,
        "name": name,
        "password_hash": password_hash,
        "role": role,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.admin_users.insert_one(new_user)
    await log_admin_activity(admin.get("email", "super_admin"), "user_created", f"Created admin user: {email}", {"role": role})
    
    del new_user["password_hash"]
    return {"message": "Admin user created", "user": new_user}

@api_router.put("/admin/users/{user_id}")
async def update_admin_user(user_id: str, updates: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update an admin user"""
    if admin.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admin can update users")
    
    # Don't allow password update through this endpoint
    if "password" in updates:
        del updates["password"]
    if "password_hash" in updates:
        del updates["password_hash"]
    
    await db.admin_users.update_one({"id": user_id}, {"$set": updates})
    await log_admin_activity(admin.get("email", "super_admin"), "user_updated", f"Updated admin user: {user_id}")
    
    return {"message": "User updated"}

@api_router.delete("/admin/users/{user_id}")
async def delete_admin_user(user_id: str, admin: dict = Depends(get_admin_user)):
    """Delete an admin user"""
    if admin.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Only super admin can delete users")
    
    user = await db.admin_users.find_one({"id": user_id}, {"_id": 0})
    if user:
        await db.admin_users.delete_one({"id": user_id})
        await log_admin_activity(admin.get("email", "super_admin"), "user_deleted", f"Deleted admin user: {user.get('email')}")
    
    return {"message": "User deleted"}

@api_router.get("/admin/roles")
async def get_admin_roles(admin: dict = Depends(get_admin_user)):
    """Get available admin roles"""
    return ADMIN_ROLES

# ============= Typography & Font Management =============
FONT_LIBRARY = {
    "luxury": [
        {"family": "Playfair Display", "weights": ["400", "700"], "category": "luxury", "style": "Elegant serif"},
        {"family": "Cormorant Garamond", "weights": ["400", "700"], "category": "luxury", "style": "Classic serif"}
    ],
    "minimal": [
        {"family": "Inter", "weights": ["400", "700"], "category": "minimal", "style": "Modern sans-serif"},
        {"family": "Poppins", "weights": ["400", "700"], "category": "minimal", "style": "Geometric sans-serif"},
        {"family": "DM Sans", "weights": ["400", "700"], "category": "minimal", "style": "Humanist sans-serif"}
    ],
    "streetwear": [
        {"family": "Bebas Neue", "weights": ["400"], "category": "streetwear", "style": "Bold display"},
        {"family": "Oswald", "weights": ["400", "700"], "category": "streetwear", "style": "Condensed sans-serif"},
        {"family": "Anton", "weights": ["400"], "category": "streetwear", "style": "Impact display"}
    ],
    "editorial": [
        {"family": "Libre Baskerville", "weights": ["400", "700"], "category": "editorial", "style": "Classic serif"},
        {"family": "Lora", "weights": ["400", "700"], "category": "editorial", "style": "Modern serif"}
    ],
    "clean": [
        {"family": "Work Sans", "weights": ["400", "700"], "category": "clean", "style": "Neutral sans-serif"},
        {"family": "Source Sans 3", "weights": ["400", "700"], "category": "clean", "style": "UI sans-serif"}
    ],
    "default": [
        {"family": "Syne", "weights": ["400", "500", "600", "700", "800"], "category": "default", "style": "Brand primary"},
        {"family": "Manrope", "weights": ["300", "400", "500", "600", "700", "800"], "category": "default", "style": "Brand secondary"}
    ]
}

FONT_PRESETS = {
    "luxury": {
        "name": "Luxury",
        "primary_font": "Playfair Display",
        "secondary_font": "Cormorant Garamond",
        "headings": {"family": "Playfair Display", "weight": "700", "letter_spacing": "-0.02em", "text_transform": "none"},
        "body": {"family": "Cormorant Garamond", "weight": "400", "letter_spacing": "0", "line_height": "1.6"},
        "buttons": {"family": "Cormorant Garamond", "weight": "700", "letter_spacing": "0.1em", "text_transform": "uppercase"}
    },
    "streetwear": {
        "name": "Streetwear",
        "primary_font": "Bebas Neue",
        "secondary_font": "Oswald",
        "headings": {"family": "Bebas Neue", "weight": "400", "letter_spacing": "0.05em", "text_transform": "uppercase"},
        "body": {"family": "Oswald", "weight": "400", "letter_spacing": "0", "line_height": "1.5"},
        "buttons": {"family": "Oswald", "weight": "700", "letter_spacing": "0.15em", "text_transform": "uppercase"}
    },
    "minimal": {
        "name": "Minimal",
        "primary_font": "Inter",
        "secondary_font": "DM Sans",
        "headings": {"family": "Inter", "weight": "700", "letter_spacing": "-0.02em", "text_transform": "none"},
        "body": {"family": "DM Sans", "weight": "400", "letter_spacing": "0", "line_height": "1.6"},
        "buttons": {"family": "Inter", "weight": "700", "letter_spacing": "0.05em", "text_transform": "uppercase"}
    },
    "editorial": {
        "name": "Editorial",
        "primary_font": "Libre Baskerville",
        "secondary_font": "Lora",
        "headings": {"family": "Libre Baskerville", "weight": "700", "letter_spacing": "0", "text_transform": "none"},
        "body": {"family": "Lora", "weight": "400", "letter_spacing": "0", "line_height": "1.7"},
        "buttons": {"family": "Libre Baskerville", "weight": "700", "letter_spacing": "0.05em", "text_transform": "uppercase"}
    },
    "default": {
        "name": "Default (Brand)",
        "primary_font": "Syne",
        "secondary_font": "Manrope",
        "headings": {"family": "Syne", "weight": "700", "letter_spacing": "-0.02em", "text_transform": "uppercase"},
        "body": {"family": "Manrope", "weight": "400", "letter_spacing": "0", "line_height": "1.5"},
        "buttons": {"family": "Manrope", "weight": "700", "letter_spacing": "0.2em", "text_transform": "uppercase"}
    }
}

def get_default_typography_settings():
    """Return default typography settings"""
    return {
        "type": "typography",
        "active_preset": "default",
        "primary_font": "Syne",
        "secondary_font": "Manrope",
        "sections": {
            "headings": {
                "family": "Syne",
                "weight": "700",
                "letter_spacing": "-0.02em",
                "line_height": "1.1",
                "text_transform": "uppercase",
                "size_desktop": 48,
                "size_tablet": 36,
                "size_mobile": 28
            },
            "body": {
                "family": "Manrope",
                "weight": "400",
                "letter_spacing": "0",
                "line_height": "1.5",
                "text_transform": "none",
                "size_desktop": 16,
                "size_tablet": 15,
                "size_mobile": 14
            },
            "buttons": {
                "family": "Manrope",
                "weight": "700",
                "letter_spacing": "0.2em",
                "line_height": "1",
                "text_transform": "uppercase",
                "size_desktop": 14,
                "size_tablet": 13,
                "size_mobile": 12
            },
            "navigation": {
                "family": "Manrope",
                "weight": "500",
                "letter_spacing": "0.05em",
                "line_height": "1",
                "text_transform": "uppercase",
                "size_desktop": 14,
                "size_tablet": 13,
                "size_mobile": 12
            },
            "product_title": {
                "family": "Syne",
                "weight": "700",
                "letter_spacing": "-0.01em",
                "line_height": "1.2",
                "text_transform": "uppercase",
                "size_desktop": 20,
                "size_tablet": 18,
                "size_mobile": 16
            },
            "product_price": {
                "family": "Manrope",
                "weight": "500",
                "letter_spacing": "0",
                "line_height": "1",
                "text_transform": "none",
                "size_desktop": 18,
                "size_tablet": 16,
                "size_mobile": 15
            },
            "announcement": {
                "family": "Manrope",
                "weight": "500",
                "letter_spacing": "0.1em",
                "line_height": "1",
                "text_transform": "uppercase",
                "size_desktop": 14,
                "size_tablet": 12,
                "size_mobile": 11
            },
            "banner": {
                "family": "Syne",
                "weight": "800",
                "letter_spacing": "-0.02em",
                "line_height": "0.95",
                "text_transform": "uppercase",
                "size_desktop": 72,
                "size_tablet": 48,
                "size_mobile": 32
            },
            "footer": {
                "family": "Manrope",
                "weight": "400",
                "letter_spacing": "0",
                "line_height": "1.6",
                "text_transform": "none",
                "size_desktop": 14,
                "size_tablet": 13,
                "size_mobile": 12
            }
        },
        "custom_fonts": []
    }

@api_router.get("/admin/typography")
async def get_typography_settings(admin: dict = Depends(get_admin_user)):
    """Get typography settings"""
    settings = await db.settings.find_one({"type": "typography"}, {"_id": 0})
    if not settings:
        settings = get_default_typography_settings()
    return settings

@api_router.put("/admin/typography")
async def update_typography_settings(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update typography settings"""
    data["type"] = "typography"
    await db.settings.update_one({"type": "typography"}, {"$set": data}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "typography_updated", "Typography settings updated")
    return {"message": "Typography settings updated"}

@api_router.get("/admin/font-library")
async def get_font_library(admin: dict = Depends(get_admin_user)):
    """Get available fonts library"""
    # Include custom fonts
    custom_fonts = await db.custom_fonts.find({}, {"_id": 0}).to_list(50)
    library = {**FONT_LIBRARY}
    if custom_fonts:
        library["custom"] = custom_fonts
    return library

@api_router.get("/admin/font-presets")
async def get_font_presets(admin: dict = Depends(get_admin_user)):
    """Get font presets"""
    # Include custom presets
    custom_presets = await db.font_presets.find({}, {"_id": 0}).to_list(20)
    presets = {**FONT_PRESETS}
    for preset in custom_presets:
        presets[preset.get("id", preset.get("name", "").lower())] = preset
    return presets

@api_router.post("/admin/font-presets")
async def create_font_preset(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create custom font preset"""
    preset_id = f"custom_{uuid.uuid4().hex[:8]}"
    data["id"] = preset_id
    data["is_custom"] = True
    await db.font_presets.insert_one({**data})
    await log_admin_activity(admin.get("email", "super_admin"), "font_preset_created", f"Created preset: {data.get('name')}")
    return {"message": "Preset created", "id": preset_id}

@api_router.post("/admin/custom-fonts")
async def upload_custom_font(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Upload custom font"""
    font_id = f"font_{uuid.uuid4().hex[:8]}"
    font_data = {
        "id": font_id,
        "family": data.get("family"),
        "weights": data.get("weights", ["400"]),
        "category": "custom",
        "style": data.get("style", "Custom font"),
        "files": data.get("files", {}),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.custom_fonts.insert_one({**font_data})
    await log_admin_activity(admin.get("email", "super_admin"), "custom_font_uploaded", f"Uploaded font: {font_data['family']}")
    return {"message": "Font uploaded", "id": font_id, "font": font_data}

@api_router.delete("/admin/custom-fonts/{font_id}")
async def delete_custom_font(font_id: str, admin: dict = Depends(get_admin_user)):
    """Delete custom font"""
    await db.custom_fonts.delete_one({"id": font_id})
    await log_admin_activity(admin.get("email", "super_admin"), "custom_font_deleted", f"Deleted font: {font_id}")
    return {"message": "Font deleted"}

@api_router.get("/typography")
async def get_public_typography():
    """Get typography settings for frontend"""
    settings = await db.settings.find_one({"type": "typography"}, {"_id": 0, "type": 0})
    if not settings:
        settings = get_default_typography_settings()
        del settings["type"]
    return settings

@api_router.get("/fonts")
async def get_public_fonts():
    """Get active fonts for frontend loading"""
    settings = await db.settings.find_one({"type": "typography"}, {"_id": 0})
    if not settings:
        return {"fonts": ["Syne", "Manrope"]}
    
    # Collect unique fonts being used
    fonts = set()
    fonts.add(settings.get("primary_font", "Syne"))
    fonts.add(settings.get("secondary_font", "Manrope"))
    
    sections = settings.get("sections", {})
    for section in sections.values():
        if isinstance(section, dict):
            fonts.add(section.get("family", "Manrope"))
    
    return {"fonts": list(fonts)}

# ============= Admin Global Search =============
def fuzzy_match(query: str, text: str) -> bool:
    """Check if query matches text with fuzzy matching"""
    if not query or not text:
        return False
    query = query.lower()
    text = str(text).lower()
    if query in text:
        return True
    if len(query) >= 3:
        for i in range(len(text) - len(query) + 1):
            substring = text[i:i + len(query)]
            diff = sum(1 for a, b in zip(query, substring) if a != b)
            if diff <= 1:
                return True
    return False

def search_in_dict(obj: Dict, query: str, path: str = "") -> List[Dict]:
    """Recursively search in dictionary and return matches with paths"""
    results = []
    for key, value in obj.items():
        current_path = f"{path}.{key}" if path else key
        if isinstance(value, dict):
            results.extend(search_in_dict(value, query, current_path))
        elif isinstance(value, list):
            for idx, item in enumerate(value):
                if isinstance(item, dict):
                    results.extend(search_in_dict(item, query, f"{current_path}[{idx}]"))
                elif fuzzy_match(query, str(item)):
                    results.append({"field": current_path, "value": item})
        else:
            if fuzzy_match(query, str(value)) or fuzzy_match(query, key):
                results.append({"field": current_path, "value": value})
    return results

@api_router.get("/admin/global-search")
async def admin_global_search(q: str = "", admin: dict = Depends(get_admin_user)):
    """Global search across all admin features, settings, and data"""
    if not q or len(q) < 2:
        return {"query": q, "total": 0, "categories": {}}
    
    query = q.strip().lower()
    results = {"query": q, "total": 0, "categories": {}}
    
    # Search Homepage Sections
    homepage_sections = await db.homepage_sections.find({}, {"_id": 0}).to_list(100)
    section_matches = []
    for section in homepage_sections:
        matches = search_in_dict(section, query)
        if matches or fuzzy_match(query, section.get("name", "")):
            section_matches.append({
                "id": section.get("id"),
                "name": section.get("name"),
                "type": section.get("type"),
                "matches": matches[:5],
                "deep_link": f"/admin?tab=homepage&section={section.get('id')}"
            })
    if section_matches:
        results["categories"]["Homepage Sections"] = section_matches
    
    # Search Products
    products = await db.products.find({}, {"_id": 0}).to_list(500)
    product_matches = []
    for product in products:
        if (fuzzy_match(query, product.get("name", "")) or 
            fuzzy_match(query, product.get("description", "")) or
            fuzzy_match(query, product.get("collection", "")) or
            fuzzy_match(query, product.get("category", ""))):
            product_matches.append({
                "id": product.get("id"),
                "name": product.get("name"),
                "collection": product.get("collection"),
                "price": product.get("price"),
                "deep_link": f"/admin?tab=products&product={product.get('id')}"
            })
    if product_matches:
        results["categories"]["Products"] = product_matches[:20]
    
    # Search Orders
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    order_matches = []
    for order in orders:
        if (fuzzy_match(query, order.get("id", "")) or 
            fuzzy_match(query, order.get("customer_email", "")) or
            fuzzy_match(query, order.get("customer_name", "")) or
            fuzzy_match(query, order.get("customer_phone", ""))):
            order_matches.append({
                "id": order.get("id"),
                "customer": order.get("customer_name") or order.get("customer_email"),
                "total": order.get("total"),
                "status": order.get("status"),
                "deep_link": f"/admin?tab=orders&order={order.get('id')}"
            })
    if order_matches:
        results["categories"]["Orders"] = order_matches[:20]
    
    # Search Settings
    settings_results = []
    settings_types = [
        ("brand", "Brand Settings", "/admin?tab=settings&section=brand"),
        ("store", "Store Settings", "/admin?tab=settings&section=store"),
        ("payment", "Payment Settings", "/admin?tab=settings&section=payment"),
        ("header", "Header Settings", "/admin?tab=settings&section=header"),
        ("announcement", "Announcement Bar", "/admin?tab=settings&section=announcements"),
        ("copyright", "Copyright Settings", "/admin?tab=settings&section=copyright"),
        ("grid", "Grid Settings", "/admin?tab=settings&section=grid"),
        ("logo", "Logo Settings", "/admin?tab=branding"),
        ("favicon", "Favicon Settings", "/admin?tab=branding"),
    ]
    
    for setting_type, name, deep_link in settings_types:
        setting = await db.settings.find_one({"type": setting_type}, {"_id": 0})
        if setting:
            matches = search_in_dict(setting, query)
            if matches or fuzzy_match(query, name) or fuzzy_match(query, setting_type):
                settings_results.append({
                    "name": name,
                    "matches": matches[:5],
                    "deep_link": deep_link
                })
    if settings_results:
        results["categories"]["Settings"] = settings_results
    
    # Search Categories
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    category_matches = []
    for cat in categories:
        if fuzzy_match(query, cat.get("name", "")) or fuzzy_match(query, cat.get("slug", "")):
            category_matches.append({
                "id": cat.get("id"),
                "name": cat.get("name"),
                "deep_link": f"/admin?tab=products&category={cat.get('id')}"
            })
    if category_matches:
        results["categories"]["Categories"] = category_matches
    
    # Search Collections
    collections = await db.collections.find({}, {"_id": 0}).to_list(100)
    collection_matches = []
    for col in collections:
        if fuzzy_match(query, col.get("name", "")) or fuzzy_match(query, col.get("slug", "")):
            collection_matches.append({
                "id": col.get("id"),
                "name": col.get("name"),
                "deep_link": f"/admin?tab=products&collection={col.get('id')}"
            })
    if collection_matches:
        results["categories"]["Collections"] = collection_matches
    
    # Search Coupons
    coupons = await db.coupons.find({}, {"_id": 0}).to_list(100)
    coupon_matches = []
    for coupon in coupons:
        if fuzzy_match(query, coupon.get("code", "")) or fuzzy_match(query, coupon.get("description", "")):
            coupon_matches.append({
                "id": coupon.get("id"),
                "code": coupon.get("code"),
                "discount": f"{coupon.get('discount_value')}{coupon.get('discount_type', '%')}",
                "deep_link": f"/admin?tab=coupons&coupon={coupon.get('id')}"
            })
    if coupon_matches:
        results["categories"]["Coupons"] = coupon_matches
    
    # Search Delivery Partners
    delivery_partners = await db.delivery_partners.find({}, {"_id": 0}).to_list(50)
    delivery_matches = []
    for partner in delivery_partners:
        if fuzzy_match(query, partner.get("name", "")) or fuzzy_match(query, partner.get("contact_email", "")):
            delivery_matches.append({
                "id": partner.get("id"),
                "name": partner.get("name"),
                "deep_link": f"/admin?tab=delivery&partner={partner.get('id')}"
            })
    if delivery_matches:
        results["categories"]["Delivery Partners"] = delivery_matches
    
    # Search Expense Categories
    expense_categories = await db.expense_categories.find({}, {"_id": 0}).to_list(50)
    expense_matches = []
    for exp in expense_categories:
        if fuzzy_match(query, exp.get("name", "")) or fuzzy_match(query, exp.get("description", "")):
            expense_matches.append({
                "id": exp.get("id"),
                "name": exp.get("name"),
                "deep_link": "/admin?tab=expenses"
            })
    if expense_matches:
        results["categories"]["Expense Categories"] = expense_matches
    
    # Search CMS Pages
    cms_pages = await db.cms_pages.find({}, {"_id": 0}).to_list(50)
    cms_matches = []
    for page in cms_pages:
        if (fuzzy_match(query, page.get("title", "")) or 
            fuzzy_match(query, page.get("slug", "")) or
            fuzzy_match(query, page.get("content", ""))):
            cms_matches.append({
                "id": page.get("id"),
                "title": page.get("title"),
                "slug": page.get("slug"),
                "deep_link": f"/admin?tab=cms&page={page.get('id')}"
            })
    if cms_matches:
        results["categories"]["CMS Pages"] = cms_matches
    
    # Search Admin Users
    admin_users = await db.admin_users.find({}, {"_id": 0, "password": 0}).to_list(50)
    user_matches = []
    for user in admin_users:
        if fuzzy_match(query, user.get("email", "")) or fuzzy_match(query, user.get("name", "")):
            user_matches.append({
                "id": user.get("id"),
                "name": user.get("name") or user.get("email"),
                "role": user.get("role"),
                "deep_link": f"/admin?tab=security&user={user.get('id')}"
            })
    if user_matches:
        results["categories"]["Admin Users"] = user_matches
    
    # Search Admin Pages (static)
    admin_pages = [
        {"name": "Dashboard", "keywords": ["dashboard", "stats", "analytics", "overview"], "deep_link": "/admin?tab=dashboard"},
        {"name": "Products", "keywords": ["products", "items", "inventory", "stock"], "deep_link": "/admin?tab=products"},
        {"name": "Orders", "keywords": ["orders", "sales", "transactions"], "deep_link": "/admin?tab=orders"},
        {"name": "Returns", "keywords": ["returns", "refunds", "exchanges"], "deep_link": "/admin?tab=returns"},
        {"name": "Coupons", "keywords": ["coupons", "discounts", "promo", "codes"], "deep_link": "/admin?tab=coupons"},
        {"name": "Delivery", "keywords": ["delivery", "shipping", "courier", "logistics"], "deep_link": "/admin?tab=delivery"},
        {"name": "Expenses", "keywords": ["expenses", "costs", "profit", "loss", "p&l"], "deep_link": "/admin?tab=expenses"},
        {"name": "Homepage", "keywords": ["homepage", "home", "landing", "hero", "banner"], "deep_link": "/admin?tab=homepage"},
        {"name": "CMS", "keywords": ["cms", "pages", "content", "blog"], "deep_link": "/admin?tab=cms"},
        {"name": "Branding", "keywords": ["branding", "logo", "favicon", "colors"], "deep_link": "/admin?tab=branding"},
        {"name": "Security", "keywords": ["security", "users", "roles", "permissions", "password"], "deep_link": "/admin?tab=security"},
        {"name": "Settings", "keywords": ["settings", "configuration", "preferences"], "deep_link": "/admin?tab=settings"},
    ]
    
    page_matches = []
    for page in admin_pages:
        if any(fuzzy_match(query, kw) for kw in page["keywords"]) or fuzzy_match(query, page["name"]):
            page_matches.append({
                "name": page["name"],
                "deep_link": page["deep_link"]
            })
    if page_matches:
        results["categories"]["Admin Pages"] = page_matches
    
    # Calculate total results
    results["total"] = sum(len(items) for items in results["categories"].values())
    
    return results

@api_router.get("/admin/global-search/suggestions")
async def admin_search_suggestions(q: str = "", admin: dict = Depends(get_admin_user)):
    """Get search suggestions for autocomplete"""
    if not q:
        return {"suggestions": []}
    
    query = q.strip().lower()
    suggestions = []
    
    common_terms = [
        "Products", "Orders", "Settings", "Homepage", "Banner", "Hero",
        "Featured", "Bestsellers", "Coupons", "Delivery", "Expenses",
        "Logo", "Favicon", "Header", "Footer", "Announcement", "Grid",
        "Colors", "Font", "Button", "CTA", "Shop Now", "View All"
    ]
    
    for term in common_terms:
        if query in term.lower():
            suggestions.append(term)
    
    products = await db.products.find(
        {"name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1}
    ).limit(5).to_list(5)
    suggestions.extend([p["name"] for p in products])
    
    collections = await db.collections.find(
        {"name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1}
    ).limit(3).to_list(3)
    suggestions.extend([c["name"] for c in collections])
    
    return {"suggestions": list(set(suggestions))[:10]}

# ============= Admin Dashboard Stats =============
@api_router.get("/admin/dashboard")
async def admin_dashboard(admin: dict = Depends(get_admin_user)):
    products = await db.products.find({}, {"_id": 0}).to_list(1000)
    if not products:
        products = PRODUCTS_DATA
    
    orders = await db.orders.find({}, {"_id": 0}).to_list(1000)
    returns = await db.returns.find({}, {"_id": 0}).to_list(1000)
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    coupons = await db.coupons.find({}, {"_id": 0}).to_list(100)
    
    # Get store settings for low stock threshold
    settings = await db.settings.find_one({"type": "store"}, {"_id": 0})
    low_stock_threshold = settings.get('low_stock_threshold', 5) if settings else 5
    
    total_stock = sum(sum(p.get('stock', {}).values()) for p in products)
    out_of_stock = len([p for p in products if sum(p.get('stock', {}).values()) == 0])
    low_stock = len([p for p in products if 0 < sum(p.get('stock', {}).values()) <= p.get('low_stock_threshold', low_stock_threshold)])
    
    # Order analytics
    pending_orders = len([o for o in orders if o.get('status') == 'pending'])
    confirmed_orders = len([o for o in orders if o.get('status') == 'confirmed'])
    shipped_orders = len([o for o in orders if o.get('status') == 'shipped'])
    delivered_orders = len([o for o in orders if o.get('status') == 'delivered'])
    cancelled_orders = len([o for o in orders if o.get('status') == 'cancelled'])
    
    completed_statuses = ['confirmed', 'shipped', 'delivered']
    total_revenue = sum(o.get('total_amount', 0) for o in orders if o.get('status') in completed_statuses)
    total_discount = sum(o.get('discount_amount', 0) for o in orders if o.get('status') in completed_statuses)
    
    # Calculate average order value
    completed_orders = [o for o in orders if o.get('status') in completed_statuses]
    avg_order_value = total_revenue // len(completed_orders) if completed_orders else 0
    
    # Payment method breakdown
    prepaid_orders = len([o for o in completed_orders if o.get('payment_method') == 'prepaid'])
    cod_orders = len([o for o in completed_orders if o.get('payment_method') == 'cod'])
    
    # Today's stats
    today = datetime.now(timezone.utc).date().isoformat()
    today_orders = [o for o in orders if o.get('created_at', '').startswith(today)]
    today_revenue = sum(o.get('total_amount', 0) for o in today_orders if o.get('status') in completed_statuses)
    
    # This week's stats (last 7 days)
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    week_orders = [o for o in orders if o.get('created_at', '') >= week_ago]
    week_revenue = sum(o.get('total_amount', 0) for o in week_orders if o.get('status') in completed_statuses)
    
    # This month's stats
    month_start = datetime.now(timezone.utc).replace(day=1).isoformat()
    month_orders = [o for o in orders if o.get('created_at', '') >= month_start]
    month_revenue = sum(o.get('total_amount', 0) for o in month_orders if o.get('status') in completed_statuses)
    
    # Low stock products list
    low_stock_products = [
        {"id": p['id'], "name": p['name'], "stock": sum(p.get('stock', {}).values())}
        for p in products 
        if 0 < sum(p.get('stock', {}).values()) <= p.get('low_stock_threshold', low_stock_threshold)
    ][:10]
    
    # Top selling products (based on order items)
    product_sales = {}
    for order in completed_orders:
        for item in order.get('items', []):
            pid = item.get('product_id')
            if pid:
                product_sales[pid] = product_sales.get(pid, 0) + item.get('quantity', 1)
    
    top_products = sorted(product_sales.items(), key=lambda x: x[1], reverse=True)[:5]
    top_selling = []
    for pid, qty in top_products:
        product = next((p for p in products if p['id'] == pid), None)
        if product:
            top_selling.append({"id": pid, "name": product['name'], "sold": qty})
    
    # Active coupons
    active_coupons = len([c for c in coupons if c.get('is_active')])
    
    return {
        "total_products": len(products),
        "total_stock": total_stock,
        "out_of_stock": out_of_stock,
        "low_stock": low_stock,
        "low_stock_products": low_stock_products,
        "total_orders": len(orders),
        "pending_orders": pending_orders,
        "confirmed_orders": confirmed_orders,
        "shipped_orders": shipped_orders,
        "delivered_orders": delivered_orders,
        "cancelled_orders": cancelled_orders,
        "total_revenue": total_revenue,
        "total_discount": total_discount,
        "avg_order_value": avg_order_value,
        "prepaid_orders": prepaid_orders,
        "cod_orders": cod_orders,
        "today_orders": len(today_orders),
        "today_revenue": today_revenue,
        "week_orders": len(week_orders),
        "week_revenue": week_revenue,
        "month_orders": len(month_orders),
        "month_revenue": month_revenue,
        "pending_returns": len([r for r in returns if r.get('status') == 'requested']),
        "total_customers": len(users),
        "active_coupons": active_coupons,
        "recent_orders": orders[:5] if orders else [],
        "top_selling": top_selling
    }

# ============= Admin Product Management =============
@api_router.get("/admin/products")
async def admin_get_products(
    admin: dict = Depends(get_admin_user),
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    stock_filter: Optional[str] = None
):
    db_products = await db.products.find({}, {"_id": 0}).to_list(1000)
    products = db_products if db_products else PRODUCTS_DATA
    
    # Get store settings for low stock threshold
    settings = await db.settings.find_one({"type": "store"}, {"_id": 0})
    low_stock_threshold = settings.get('low_stock_threshold', 5) if settings else 5
    
    # Add low_stock_warning flag to each product
    for p in products:
        total = sum(p.get('stock', {}).values())
        threshold = p.get('low_stock_threshold', low_stock_threshold)
        p['total_stock'] = total
        p['low_stock_warning'] = 0 < total <= threshold
    
    if search:
        search_lower = search.lower()
        products = [p for p in products if search_lower in p.get('name', '').lower() or search_lower in p.get('id', '').lower() or search_lower in p.get('sku', '').lower()]
    
    if category:
        products = [p for p in products if p.get('category') == category or p.get('collection') == category]
    
    if status:
        products = [p for p in products if p.get('status', 'active') == status]
    
    if stock_filter == 'out_of_stock':
        products = [p for p in products if p['total_stock'] == 0]
    elif stock_filter == 'low_stock':
        products = [p for p in products if p.get('low_stock_warning')]
    elif stock_filter == 'in_stock':
        products = [p for p in products if p['total_stock'] > 0]
    
    return products

@api_router.post("/admin/products")
async def create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    global PRODUCTS_DATA
    product_id = product.sku or f"prod_{str(uuid.uuid4())[:8]}"
    
    # Auto-generate slug if not provided
    slug = product.slug or product.name.lower().replace(' ', '-').replace('/', '-')
    
    # Auto-set status based on stock
    total_stock = sum(product.stock.values()) if product.stock else 0
    auto_status = product.status if product.status != "active" else ("out_of_stock" if total_stock == 0 else "active")
    
    product_doc = {
        "id": product_id,
        **product.dict(),
        "slug": slug,
        "status": auto_status,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if not product_doc["stock"]:
        product_doc["stock"] = {size: 0 for size in product_doc["sizes"]}
    
    # Set collection from category if not provided
    if not product_doc.get("collection"):
        product_doc["collection"] = product_doc.get("category", "")
    
    await db.products.insert_one(product_doc)
    
    json_product = {k: v for k, v in product_doc.items() if k not in ['created_at', 'updated_at', '_id']}
    PRODUCTS_DATA.append(json_product)
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    return {"message": "Product created successfully", "product": {k: v for k, v in product_doc.items() if k != '_id'}}

@api_router.post("/admin/products/bulk")
async def bulk_create_products(products: List[ProductCreate], admin: dict = Depends(get_admin_user)):
    """Bulk create multiple products at once"""
    global PRODUCTS_DATA
    created = []
    errors = []
    
    for idx, product in enumerate(products):
        try:
            product_id = product.sku or f"prod_{str(uuid.uuid4())[:8]}"
            slug = product.slug or product.name.lower().replace(' ', '-').replace('/', '-')
            total_stock = sum(product.stock.values()) if product.stock else 0
            auto_status = product.status if product.status != "active" else ("out_of_stock" if total_stock == 0 else "active")
            
            product_doc = {
                "id": product_id,
                **product.dict(),
                "slug": slug,
                "status": auto_status,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
            
            if not product_doc["stock"]:
                product_doc["stock"] = {size: 0 for size in product_doc["sizes"]}
            
            if not product_doc.get("collection"):
                product_doc["collection"] = product_doc.get("category", "")
            
            await db.products.insert_one(product_doc)
            
            json_product = {k: v for k, v in product_doc.items() if k not in ['created_at', 'updated_at', '_id']}
            PRODUCTS_DATA.append(json_product)
            created.append({"id": product_id, "name": product.name})
        except Exception as e:
            errors.append({"index": idx, "name": product.name, "error": str(e)})
    
    # Save to JSON file
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    return {
        "message": f"Created {len(created)} products",
        "created": created,
        "errors": errors
    }

@api_router.put("/admin/products/{product_id}")
async def update_product(product_id: str, updates: ProductUpdate, admin: dict = Depends(get_admin_user)):
    global PRODUCTS_DATA
    
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    
    # Auto-update status based on stock
    if 'stock' in update_data:
        total_stock = sum(update_data['stock'].values())
        if total_stock == 0 and update_data.get('status', 'active') == 'active':
            update_data['status'] = 'out_of_stock'
        elif total_stock > 0 and update_data.get('status') == 'out_of_stock':
            update_data['status'] = 'active'
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.products.update_one({"id": product_id}, {"$set": update_data})
    
    for idx, p in enumerate(PRODUCTS_DATA):
        if p['id'] == product_id:
            PRODUCTS_DATA[idx].update({k: v for k, v in update_data.items() if k not in ['updated_at', '_id']})
            if '_id' in PRODUCTS_DATA[idx]:
                del PRODUCTS_DATA[idx]['_id']
            break
    
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    updated_product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not updated_product:
        updated_product = next((p for p in PRODUCTS_DATA if p['id'] == product_id), None)
    
    return {"message": "Product updated successfully", "product": updated_product}

@api_router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    global PRODUCTS_DATA
    await db.products.delete_one({"id": product_id})
    PRODUCTS_DATA = [p for p in PRODUCTS_DATA if p['id'] != product_id]
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    return {"message": "Product deleted successfully"}

@api_router.post("/admin/products/{product_id}/duplicate")
async def duplicate_product(product_id: str, admin: dict = Depends(get_admin_user)):
    original = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not original:
        original = next((p for p in PRODUCTS_DATA if p['id'] == product_id), None)
    if not original:
        raise HTTPException(status_code=404, detail="Product not found")
    
    new_id = f"prod_{str(uuid.uuid4())[:8]}"
    new_product = {**original, "id": new_id, "name": f"{original['name']} (Copy)", "slug": f"{original.get('slug', '')}-copy", "created_at": datetime.now(timezone.utc).isoformat()}
    
    await db.products.insert_one(new_product)
    PRODUCTS_DATA.append({k: v for k, v in new_product.items() if k not in ['_id']})
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    return {"message": "Product duplicated", "product": {k: v for k, v in new_product.items() if k != '_id'}}

@api_router.post("/admin/products/bulk-stock")
async def bulk_update_stock(updates: List[Dict[str, Any]], admin: dict = Depends(get_admin_user)):
    global PRODUCTS_DATA
    updated_count = 0
    
    for update in updates:
        product_id = update.get('id')
        new_stock = update.get('stock', {})
        
        if product_id and new_stock:
            # Auto-update status
            total = sum(new_stock.values())
            status_update = {"stock": new_stock, "updated_at": datetime.now(timezone.utc).isoformat()}
            if total == 0:
                status_update["status"] = "out_of_stock"
            elif total > 0:
                # Check if currently out_of_stock, then set to active
                existing = await db.products.find_one({"id": product_id}, {"_id": 0, "status": 1})
                if existing and existing.get('status') == 'out_of_stock':
                    status_update["status"] = "active"
            
            await db.products.update_one({"id": product_id}, {"$set": status_update})
            
            for idx, p in enumerate(PRODUCTS_DATA):
                if p['id'] == product_id:
                    PRODUCTS_DATA[idx]['stock'] = new_stock
                    if total == 0:
                        PRODUCTS_DATA[idx]['status'] = 'out_of_stock'
                    break
            updated_count += 1
    
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    return {"message": f"Updated stock for {updated_count} products"}

@api_router.post("/admin/upload-image")
async def upload_image(file: UploadFile = File(...), admin: dict = Depends(get_admin_user)):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:  # Increased to 10MB for high-res
        raise HTTPException(status_code=400, detail="Image must be less than 10MB")
    
    base64_content = base64.b64encode(content).decode('utf-8')
    data_url = f"data:{file.content_type};base64,{base64_content}"
    
    image_id = f"img_{str(uuid.uuid4())[:8]}"
    await db.images.insert_one({
        "id": image_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "size": len(content),
        "data": data_url,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"url": data_url, "image_id": image_id, "filename": file.filename}

# ============= Admin Size Management =============
@api_router.get("/admin/sizes")
async def get_sizes(admin: dict = Depends(get_admin_user)):
    sizes = await db.sizes.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    if not sizes:
        # Create default sizes
        defaults = [
            {"id": "size_xs", "name": "XS", "label": "Extra Small", "display_order": 0, "is_active": True, "measurements": {"chest": "34", "length": "25"}},
            {"id": "size_s", "name": "S", "label": "Small", "display_order": 1, "is_active": True, "measurements": {"chest": "36", "length": "26"}},
            {"id": "size_m", "name": "M", "label": "Medium", "display_order": 2, "is_active": True, "measurements": {"chest": "38", "length": "27"}},
            {"id": "size_l", "name": "L", "label": "Large", "display_order": 3, "is_active": True, "measurements": {"chest": "40", "length": "28"}},
            {"id": "size_xl", "name": "XL", "label": "Extra Large", "display_order": 4, "is_active": True, "measurements": {"chest": "42", "length": "29"}},
            {"id": "size_xxl", "name": "XXL", "label": "Double XL", "display_order": 5, "is_active": True, "measurements": {"chest": "44", "length": "30"}},
            {"id": "size_3xl", "name": "3XL", "label": "Triple XL", "display_order": 6, "is_active": False, "measurements": {"chest": "46", "length": "31"}}
        ]
        for s in defaults:
            await db.sizes.insert_one(s)
        sizes = defaults
    return sizes

@api_router.post("/admin/sizes")
async def create_size(size: SizeCreate, admin: dict = Depends(get_admin_user)):
    size_id = f"size_{size.name.lower().replace(' ', '_')}"
    size_doc = {"id": size_id, **size.dict(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.sizes.insert_one(size_doc)
    return {"message": "Size created", "size": {k: v for k, v in size_doc.items() if k != '_id'}}

@api_router.put("/admin/sizes/{size_id}")
async def update_size(size_id: str, updates: SizeUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    await db.sizes.update_one({"id": size_id}, {"$set": update_data})
    updated = await db.sizes.find_one({"id": size_id}, {"_id": 0})
    return {"message": "Size updated", "size": updated}

@api_router.delete("/admin/sizes/{size_id}")
async def delete_size(size_id: str, admin: dict = Depends(get_admin_user)):
    await db.sizes.delete_one({"id": size_id})
    return {"message": "Size deleted"}

@api_router.put("/admin/sizes/reorder")
async def reorder_sizes(order: List[Dict[str, Any]], admin: dict = Depends(get_admin_user)):
    for item in order:
        await db.sizes.update_one({"id": item['id']}, {"$set": {"display_order": item['display_order']}})
    return {"message": "Sizes reordered"}

# ============= Admin Category Management =============
@api_router.get("/admin/categories")
async def get_categories(admin: dict = Depends(get_admin_user)):
    categories = await db.categories.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    if not categories:
        # Create default categories
        defaults = [
            {"id": "cat_oversized", "name": "Oversized T-Shirts", "slug": "oversized", "description": "Oversized / relaxed fits", "is_active": True, "display_order": 1, "default_sizes": ["S", "M", "L", "XL", "XXL"]},
            {"id": "cat_regular", "name": "Regular Fit T-Shirts", "slug": "regular", "description": "Standard everyday fit", "is_active": True, "display_order": 2, "default_sizes": ["S", "M", "L", "XL", "XXL"]},
            {"id": "cat_typography", "name": "Typography T-Shirts", "slug": "typography", "description": "Word-based designs", "is_active": True, "display_order": 3, "default_sizes": ["S", "M", "L", "XL", "XXL"]}
        ]
        for cat in defaults:
            await db.categories.insert_one(cat)
        categories = defaults
    return categories

@api_router.get("/categories")
async def get_public_categories():
    categories = await db.categories.find({"is_active": True}, {"_id": 0}).sort("display_order", 1).to_list(100)
    if not categories:
        return [
            {"id": "cat_oversized", "name": "Oversized T-Shirts", "slug": "oversized"},
            {"id": "cat_regular", "name": "Regular Fit T-Shirts", "slug": "regular"},
            {"id": "cat_typography", "name": "Typography T-Shirts", "slug": "typography"}
        ]
    return categories

@api_router.post("/admin/categories")
async def create_category(category: CategoryCreate, admin: dict = Depends(get_admin_user)):
    cat_id = f"cat_{str(uuid.uuid4())[:8]}"
    cat_doc = {"id": cat_id, **category.dict(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.categories.insert_one(cat_doc)
    return {"message": "Category created", "category": {k: v for k, v in cat_doc.items() if k != '_id'}}

# IMPORTANT: Reorder endpoint must be defined BEFORE {category_id} routes to avoid route conflict
@api_router.put("/admin/categories/reorder")
async def reorder_categories(order: List[Dict[str, Any]], admin: dict = Depends(get_admin_user)):
    for item in order:
        await db.categories.update_one({"id": item['id']}, {"$set": {"display_order": item['display_order']}})
    return {"message": "Categories reordered"}

@api_router.put("/admin/categories/{category_id}")
async def update_category(category_id: str, updates: CategoryUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    await db.categories.update_one({"id": category_id}, {"$set": update_data})
    updated = await db.categories.find_one({"id": category_id}, {"_id": 0})
    return {"message": "Category updated", "category": updated}

@api_router.delete("/admin/categories/{category_id}")
async def delete_category(category_id: str, admin: dict = Depends(get_admin_user)):
    await db.categories.delete_one({"id": category_id})
    return {"message": "Category deleted"}

# ============= Admin Collection Management =============
@api_router.get("/admin/collections")
async def get_admin_collections(admin: dict = Depends(get_admin_user)):
    collections = await db.collections.find({}, {"_id": 0}).sort("display_order", 1).to_list(100)
    if not collections:
        # Create default collections
        defaults = [
            {"id": "col_new", "name": "New Drops", "slug": "new-drops", "description": "Latest arrivals", "is_active": True, "display_order": 1, "type": "auto", "auto_rules": {"field": "new_arrival", "value": True}},
            {"id": "col_best", "name": "Best Sellers", "slug": "best-sellers", "description": "Top selling products", "is_active": True, "display_order": 2, "type": "auto", "auto_rules": {"field": "bestseller", "value": True}},
            {"id": "col_limited", "name": "Limited Edition", "slug": "limited-edition", "description": "Limited drops", "is_active": True, "display_order": 3, "type": "auto", "auto_rules": {"field": "limited", "value": True}}
        ]
        for col in defaults:
            await db.collections.insert_one(col)
        collections = defaults
    return collections

@api_router.post("/admin/collections")
async def create_collection(collection: CollectionCreate, admin: dict = Depends(get_admin_user)):
    col_id = f"col_{str(uuid.uuid4())[:8]}"
    col_doc = {"id": col_id, **collection.dict(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.collections.insert_one(col_doc)
    return {"message": "Collection created", "collection": {k: v for k, v in col_doc.items() if k != '_id'}}

@api_router.put("/admin/collections/{collection_id}")
async def update_collection(collection_id: str, updates: CollectionUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    await db.collections.update_one({"id": collection_id}, {"$set": update_data})
    updated = await db.collections.find_one({"id": collection_id}, {"_id": 0})
    return {"message": "Collection updated", "collection": updated}

@api_router.delete("/admin/collections/{collection_id}")
async def delete_collection(collection_id: str, admin: dict = Depends(get_admin_user)):
    await db.collections.delete_one({"id": collection_id})
    return {"message": "Collection deleted"}

# ============= Admin Brand Settings =============
@api_router.get("/admin/brand-settings")
async def get_brand_settings(admin: dict = Depends(get_admin_user)):
    settings = await db.settings.find_one({"type": "brand"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "brand",
            "brand_name": "THE DHEET CLUB",
            "tagline": "Silent Power",
            "logo_url": "",
            "favicon_url": "",
            "contact_details": [
                {"id": "contact_1", "type": "email", "value": "support@thedheelclub.com", "label": "Customer Support", "is_visible": True, "display_order": 1},
                {"id": "contact_2", "type": "phone", "value": "+91 9876543210", "label": "Orders", "is_visible": True, "display_order": 2},
                {"id": "contact_3", "type": "whatsapp", "value": "+91 9876543210", "label": "WhatsApp Support", "is_visible": True, "display_order": 3}
            ],
            "addresses": [
                {"id": "addr_brand", "type": "brand", "label": "Registered Office", "address_line1": "", "address_line2": "", "city": "", "state": "", "pincode": "", "country": "India", "is_visible": True},
                {"id": "addr_warehouse", "type": "warehouse", "label": "Warehouse", "address_line1": "", "address_line2": "", "city": "", "state": "", "pincode": "", "country": "India", "is_visible": False},
                {"id": "addr_return", "type": "return", "label": "Return Address", "address_line1": "", "address_line2": "", "city": "", "state": "", "pincode": "", "country": "India", "is_visible": True}
            ],
            "social_links": {
                "instagram": "",
                "facebook": "",
                "twitter": "",
                "youtube": ""
            },
            "business_hours": "Monday - Saturday: 10:00 AM - 7:00 PM IST",
            "support_email": "support@thedheelclub.com",
            "support_phone": "+91 9876543210"
        }
        await db.settings.insert_one(settings)
    return settings

@api_router.put("/admin/brand-settings")
async def update_brand_settings(updates: BrandSettingsUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.settings.update_one({"type": "brand"}, {"$set": update_data}, upsert=True)
    updated = await db.settings.find_one({"type": "brand"}, {"_id": 0})
    return {"message": "Brand settings updated", "settings": updated}

# Public endpoint for website
@api_router.get("/brand-info")
async def get_public_brand_info():
    settings = await db.settings.find_one({"type": "brand"}, {"_id": 0})
    if not settings:
        return {"brand_name": "THE DHEET CLUB", "tagline": "Silent Power"}
    
    # Filter only visible contact details and addresses
    visible_contacts = [c for c in settings.get('contact_details', []) if c.get('is_visible')]
    visible_addresses = [a for a in settings.get('addresses', []) if a.get('is_visible')]
    
    return {
        "brand_name": settings.get('brand_name'),
        "tagline": settings.get('tagline'),
        "logo_url": settings.get('logo_url'),
        "contact_details": visible_contacts,
        "addresses": visible_addresses,
        "social_links": settings.get('social_links', {}),
        "business_hours": settings.get('business_hours'),
        "support_email": settings.get('support_email'),
        "support_phone": settings.get('support_phone')
    }

# ============= Admin Order Management =============
@api_router.get("/admin/orders")
async def admin_get_orders(
    admin: dict = Depends(get_admin_user),
    status: Optional[str] = None,
    search: Optional[str] = None
):
    query = {}
    if status:
        query["status"] = status
    
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    if search:
        search_lower = search.lower()
        orders = [o for o in orders if 
            search_lower in o.get('id', '').lower() or 
            search_lower in o.get('address', {}).get('full_name', '').lower() or
            search_lower in o.get('address', {}).get('phone', '')]
    
    return orders

@api_router.put("/admin/orders/{order_id}")
async def update_order_status(order_id: str, update: OrderStatusUpdate, admin: dict = Depends(get_admin_user)):
    old_order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not old_order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    old_status = old_order.get('status')
    update_data = {"status": update.status, "updated_at": datetime.now(timezone.utc).isoformat()}
    
    if update.tracking_number:
        update_data["tracking_number"] = update.tracking_number
    if update.courier:
        update_data["courier"] = update.courier
    if update.notes:
        update_data["admin_notes"] = update.notes
    
    # Add to tracking history
    if update.status != old_status:
        tracking_update = {
            "id": str(uuid.uuid4()),
            "status": update.status,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "added_by": "admin"
        }
        await db.orders.update_one(
            {"id": order_id},
            {"$push": {"tracking_history": tracking_update}}
        )
    
    await db.orders.update_one({"id": order_id}, {"$set": update_data})
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    # Send email notification for status changes
    if update.status != old_status:
        email_settings = await db.settings.find_one({"type": "email_notifications"}, {"_id": 0})
        if email_settings:
            if update.status == 'shipped' and email_settings.get('order_shipped', True):
                await send_order_status_email(updated, 'shipped', update.tracking_number, update.courier)
            elif update.status == 'delivered' and email_settings.get('order_delivered', True):
                await send_order_status_email(updated, 'delivered')
            elif update.status == 'cancelled' and email_settings.get('order_cancelled', True):
                await send_order_status_email(updated, 'cancelled')
    
    return {"message": "Order updated", "order": updated}

# ============= Admin Returns Management =============
@api_router.get("/admin/returns")
async def admin_get_returns(admin: dict = Depends(get_admin_user), status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    returns = await db.returns.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return returns

@api_router.post("/returns")
async def create_return_request(return_req: ReturnRequest, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": return_req.order_id, "user_id": current_user['id']}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return_id = f"ret_{str(uuid.uuid4())[:8]}"
    return_doc = {
        "id": return_id,
        "order_id": return_req.order_id,
        "user_id": current_user['id'],
        "reason": return_req.reason,
        "images": return_req.images,
        "items": order.get('items', []),  # Store items for stock restore
        "status": "requested",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.returns.insert_one(return_doc)
    return {"message": "Return request submitted", "return": {k: v for k, v in return_doc.items() if k != '_id'}}

@api_router.put("/admin/returns/{return_id}")
async def update_return_status(return_id: str, update: ReturnStatusUpdate, admin: dict = Depends(get_admin_user)):
    global PRODUCTS_DATA
    
    update_data = {"status": update.status, "updated_at": datetime.now(timezone.utc).isoformat()}
    if update.admin_notes:
        update_data["admin_notes"] = update.admin_notes
    if update.refund_amount:
        update_data["refund_amount"] = update.refund_amount
    
    # Auto-restore stock if approved and restore_stock is True
    if update.status == "approved" and update.restore_stock:
        return_doc = await db.returns.find_one({"id": return_id}, {"_id": 0})
        if return_doc and return_doc.get('items'):
            for item in return_doc['items']:
                product_id = item.get('product_id')
                size = item.get('size')
                quantity = item.get('quantity', 1)
                
                if product_id and size:
                    # Restore stock in DB
                    await db.products.update_one(
                        {"id": product_id}, 
                        {"$inc": {f"stock.{size}": quantity}}
                    )
                    
                    # Update JSON file
                    for idx, p in enumerate(PRODUCTS_DATA):
                        if p['id'] == product_id:
                            PRODUCTS_DATA[idx]['stock'][size] = PRODUCTS_DATA[idx]['stock'].get(size, 0) + quantity
                            # Update status if was out of stock
                            if PRODUCTS_DATA[idx].get('status') == 'out_of_stock':
                                PRODUCTS_DATA[idx]['status'] = 'active'
                            break
            
            with open(PRODUCTS_FILE, 'w') as f:
                json.dump(PRODUCTS_DATA, f, indent=2)
            
            update_data["stock_restored"] = True
    
    await db.returns.update_one({"id": return_id}, {"$set": update_data})
    updated = await db.returns.find_one({"id": return_id}, {"_id": 0})
    return {"message": "Return updated", "return": updated}

# ============= Admin Coupon Management =============
@api_router.get("/admin/coupons")
async def get_coupons(admin: dict = Depends(get_admin_user)):
    coupons = await db.coupons.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    if not coupons:
        # Create default coupons with full schema
        defaults = [
            {
                "id": "coup_dheet10", 
                "code": "DHEET10", 
                "discount_type": "percentage", 
                "discount_value": 10, 
                "min_cart_value": 500, 
                "max_discount_cap": None,
                "max_uses": None,
                "max_uses_per_user": 3,
                "is_active": True, 
                "used_count": 0,
                "valid_from": None,
                "valid_until": None,
                "first_order_only": False,
                "one_per_order": True,
                "apply_before_tax": True,
                "description": "10% off on orders above ₹500",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": "coup_flat100", 
                "code": "FLAT100", 
                "discount_type": "flat", 
                "discount_value": 100, 
                "min_cart_value": 1000, 
                "max_discount_cap": None,
                "max_uses": None,
                "max_uses_per_user": 2,
                "is_active": True, 
                "used_count": 0,
                "valid_from": None,
                "valid_until": None,
                "first_order_only": False,
                "one_per_order": True,
                "apply_before_tax": True,
                "description": "₹100 off on orders above ₹1000",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": "coup_welcome20", 
                "code": "WELCOME20", 
                "discount_type": "percentage", 
                "discount_value": 20, 
                "min_cart_value": 0, 
                "max_discount_cap": 500,
                "max_uses": None,
                "max_uses_per_user": 1,
                "is_active": True, 
                "used_count": 0,
                "valid_from": None,
                "valid_until": None,
                "first_order_only": True,
                "one_per_order": True,
                "apply_before_tax": True,
                "description": "20% off for first-time customers (max ₹500)",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        ]
        for c in defaults:
            await db.coupons.insert_one(c)
        coupons = defaults
    
    # Add computed status for each coupon
    now = datetime.now(timezone.utc)
    for coupon in coupons:
        coupon['status'] = get_coupon_status(coupon, now)
        # Get total discount given
        coupon['total_discount_given'] = await get_coupon_total_discount(coupon['code'])
    
    return coupons

def get_coupon_status(coupon: dict, now: datetime) -> str:
    """Calculate coupon status based on dates and active flag"""
    if not coupon.get('is_active'):
        return 'disabled'
    
    valid_from = coupon.get('valid_from')
    valid_until = coupon.get('valid_until')
    
    if valid_from:
        try:
            start = datetime.fromisoformat(valid_from.replace('Z', '+00:00'))
            if now < start:
                return 'scheduled'
        except:
            pass
    
    if valid_until:
        try:
            end = datetime.fromisoformat(valid_until.replace('Z', '+00:00'))
            if now > end:
                return 'expired'
        except:
            pass
    
    max_uses = coupon.get('max_uses')
    if max_uses and coupon.get('used_count', 0) >= max_uses:
        return 'exhausted'
    
    return 'active'

async def get_coupon_total_discount(code: str) -> int:
    """Get total discount amount given by a coupon"""
    orders = await db.orders.find({"coupon_code": code}, {"_id": 0, "discount_amount": 1}).to_list(1000)
    return sum(o.get('discount_amount', 0) for o in orders)

@api_router.get("/admin/coupons/{coupon_id}/analytics")
async def get_coupon_analytics(coupon_id: str, admin: dict = Depends(get_admin_user)):
    """Get detailed analytics for a specific coupon"""
    coupon = await db.coupons.find_one({"id": coupon_id}, {"_id": 0})
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    
    # Get all orders using this coupon
    orders = await db.orders.find(
        {"coupon_code": coupon['code']}, 
        {"_id": 0, "id": 1, "total_amount": 1, "discount_amount": 1, "created_at": 1, "user_id": 1}
    ).to_list(1000)
    
    total_discount = sum(o.get('discount_amount', 0) for o in orders)
    total_orders = len(orders)
    unique_users = len(set(o.get('user_id') for o in orders if o.get('user_id')))
    
    return {
        "coupon": coupon,
        "analytics": {
            "total_uses": total_orders,
            "unique_users": unique_users,
            "total_discount_given": total_discount,
            "average_discount": total_discount // total_orders if total_orders > 0 else 0,
            "orders": orders[:20]  # Last 20 orders
        }
    }

@api_router.post("/admin/coupons")
async def create_coupon(coupon: CouponCreate, admin: dict = Depends(get_admin_user)):
    # Check if code already exists
    existing = await db.coupons.find_one({"code": coupon.code.upper()})
    if existing:
        raise HTTPException(status_code=400, detail="Coupon code already exists")
    
    coup_id = f"coup_{str(uuid.uuid4())[:8]}"
    coup_doc = {
        "id": coup_id, 
        **coupon.dict(),
        "code": coupon.code.upper(),
        "used_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.coupons.insert_one(coup_doc)
    return {"message": "Coupon created", "coupon": {k: v for k, v in coup_doc.items() if k != '_id'}}

@api_router.post("/admin/coupons/generate")
async def generate_random_coupon(admin: dict = Depends(get_admin_user)):
    """Generate a random coupon code"""
    import random
    import string
    code = 'DHEET' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return {"code": code}

@api_router.put("/admin/coupons/{coupon_id}")
async def update_coupon(coupon_id: str, updates: CouponUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    await db.coupons.update_one({"id": coupon_id}, {"$set": update_data})
    updated = await db.coupons.find_one({"id": coupon_id}, {"_id": 0})
    return {"message": "Coupon updated", "coupon": updated}

@api_router.delete("/admin/coupons/{coupon_id}")
async def delete_coupon(coupon_id: str, admin: dict = Depends(get_admin_user)):
    await db.coupons.delete_one({"id": coupon_id})
    return {"message": "Coupon deleted"}

# ============= QR Discount Coupon Campaigns =============
import qrcode
import io
import base64

@api_router.get("/admin/qr-campaigns")
async def get_qr_campaigns(admin: dict = Depends(get_admin_user)):
    """Get all QR coupon campaigns"""
    campaigns = await db.qr_campaigns.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Compute stats for each campaign
    for campaign in campaigns:
        codes = await db.qr_codes.find({"campaign_id": campaign["id"]}, {"_id": 0}).to_list(10000)
        campaign["total_codes"] = len(codes)
        campaign["redeemed_codes"] = len([c for c in codes if c.get("is_redeemed")])
        campaign["locked_codes"] = len([c for c in codes if c.get("locked_to_customer")])
    
    return campaigns

@api_router.post("/admin/qr-campaigns")
async def create_qr_campaign(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a new QR coupon campaign with auto-generated codes"""
    import random
    import string
    
    campaign_id = f"qrc_{str(uuid.uuid4())[:8]}"
    num_codes = data.get("num_codes", 100)
    
    campaign = {
        "id": campaign_id,
        "name": data.get("name", "New Campaign"),
        "description": data.get("description", ""),
        "discount_type": data.get("discount_type", "percentage"),  # percentage or flat
        "discount_value": data.get("discount_value", 10),
        "max_discount_cap": data.get("max_discount_cap"),
        "min_cart_value": data.get("min_cart_value", 0),
        "valid_from": data.get("valid_from"),
        "valid_until": data.get("valid_until"),
        "one_per_customer": data.get("one_per_customer", True),
        "single_use": data.get("single_use", True),  # Each QR code can only be used once
        "lock_to_first_scanner": data.get("lock_to_first_scanner", True),  # Lock QR to first customer who scans
        "require_registration": data.get("require_registration", True),  # Must be logged in to use
        "is_active": data.get("is_active", True),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin.get("email", "admin")
    }
    
    await db.qr_campaigns.insert_one({**campaign})
    
    # Generate QR codes
    codes = []
    code_prefix = data.get("code_prefix", "QR")
    for i in range(num_codes):
        code_id = f"qcd_{str(uuid.uuid4())[:8]}"
        code_value = f"{code_prefix}{random.randint(100000, 999999)}"
        
        qr_code = {
            "id": code_id,
            "campaign_id": campaign_id,
            "code": code_value,
            "is_redeemed": False,
            "locked_to_customer": None,
            "locked_to_email": None,
            "locked_at": None,
            "redeemed_at": None,
            "redeemed_order_id": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        codes.append(qr_code)
    
    if codes:
        await db.qr_codes.insert_many([{**c} for c in codes])
    
    await log_admin_activity(admin.get("email", "admin"), "qr_campaign_created", f"Created QR campaign '{campaign['name']}' with {num_codes} codes")
    
    return {"message": "Campaign created", "campaign": campaign, "codes_generated": num_codes}

@api_router.get("/admin/qr-campaigns/{campaign_id}")
async def get_qr_campaign(campaign_id: str, admin: dict = Depends(get_admin_user)):
    """Get campaign details with all codes"""
    campaign = await db.qr_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    codes = await db.qr_codes.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
    campaign["codes"] = codes
    campaign["total_codes"] = len(codes)
    campaign["redeemed_codes"] = len([c for c in codes if c.get("is_redeemed")])
    campaign["locked_codes"] = len([c for c in codes if c.get("locked_to_customer")])
    
    return campaign

@api_router.put("/admin/qr-campaigns/{campaign_id}")
async def update_qr_campaign(campaign_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update campaign settings"""
    data.pop("id", None)
    data.pop("codes", None)
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.qr_campaigns.update_one({"id": campaign_id}, {"$set": data})
    updated = await db.qr_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    return {"message": "Campaign updated", "campaign": updated}

@api_router.delete("/admin/qr-campaigns/{campaign_id}")
async def delete_qr_campaign(campaign_id: str, admin: dict = Depends(get_admin_user)):
    """Delete campaign and all its codes"""
    await db.qr_codes.delete_many({"campaign_id": campaign_id})
    await db.qr_campaigns.delete_one({"id": campaign_id})
    return {"message": "Campaign and all codes deleted"}

@api_router.post("/admin/qr-campaigns/{campaign_id}/generate-more")
async def generate_more_codes(campaign_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Generate additional codes for a campaign"""
    import random
    
    campaign = await db.qr_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    num_codes = data.get("num_codes", 50)
    code_prefix = data.get("code_prefix", "QR")
    
    codes = []
    for i in range(num_codes):
        code_id = f"qcd_{str(uuid.uuid4())[:8]}"
        code_value = f"{code_prefix}{random.randint(100000, 999999)}"
        
        qr_code = {
            "id": code_id,
            "campaign_id": campaign_id,
            "code": code_value,
            "is_redeemed": False,
            "locked_to_customer": None,
            "locked_to_email": None,
            "locked_at": None,
            "redeemed_at": None,
            "redeemed_order_id": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        codes.append(qr_code)
    
    if codes:
        await db.qr_codes.insert_many([{**c} for c in codes])
    
    return {"message": f"{num_codes} codes generated", "codes_generated": num_codes}

@api_router.get("/admin/qr-campaigns/{campaign_id}/qr-image/{code_id}")
async def get_qr_code_image(campaign_id: str, code_id: str, admin: dict = Depends(get_admin_user)):
    """Generate QR code image for a specific code"""
    code = await db.qr_codes.find_one({"id": code_id, "campaign_id": campaign_id}, {"_id": 0})
    if not code:
        raise HTTPException(status_code=404, detail="Code not found")
    
    # Generate QR code URL - this should point to your frontend
    # Frontend URL will handle the redemption flow
    base_url = os.environ.get("FRONTEND_URL", "https://your-store.com")
    qr_url = f"{base_url}/redeem-qr?code={code['code']}"
    
    # Generate QR image
    qr = qrcode.QRCode(version=1, box_size=10, border=4)
    qr.add_data(qr_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    img_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {"qr_image": f"data:image/png;base64,{img_base64}", "code": code["code"], "url": qr_url}

@api_router.get("/admin/qr-campaigns/{campaign_id}/download-all")
async def download_all_qr_codes(campaign_id: str, admin: dict = Depends(get_admin_user)):
    """Get all codes as CSV for printing/distribution"""
    campaign = await db.qr_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    codes = await db.qr_codes.find({"campaign_id": campaign_id}, {"_id": 0}).to_list(10000)
    base_url = os.environ.get("FRONTEND_URL", "https://your-store.com")
    
    csv_data = "Code,URL,Status,Locked To,Redeemed At\n"
    for code in codes:
        status = "Redeemed" if code.get("is_redeemed") else ("Locked" if code.get("locked_to_customer") else "Available")
        locked_to = code.get("locked_to_email", "")
        redeemed_at = code.get("redeemed_at", "")
        url = f"{base_url}/redeem-qr?code={code['code']}"
        csv_data += f"{code['code']},{url},{status},{locked_to},{redeemed_at}\n"
    
    return {"csv": csv_data, "campaign_name": campaign["name"], "total_codes": len(codes)}

# Public QR Code Redemption APIs
@api_router.post("/qr-code/scan")
async def scan_qr_code(data: Dict[str, Any]):
    """Scan/validate a QR code (locks it to customer if applicable)"""
    code_value = data.get("code")
    customer_id = data.get("customer_id")
    customer_email = data.get("email")
    
    if not code_value:
        raise HTTPException(status_code=400, detail="Code is required")
    
    # Find the code
    qr_code = await db.qr_codes.find_one({"code": code_value}, {"_id": 0})
    if not qr_code:
        return {"valid": False, "message": "Invalid code"}
    
    # Get campaign
    campaign = await db.qr_campaigns.find_one({"id": qr_code["campaign_id"]}, {"_id": 0})
    if not campaign:
        return {"valid": False, "message": "Campaign not found"}
    
    # Check if campaign is active
    if not campaign.get("is_active"):
        return {"valid": False, "message": "This campaign has ended"}
    
    # Check validity dates
    now = datetime.now(timezone.utc)
    if campaign.get("valid_from"):
        valid_from = datetime.fromisoformat(campaign["valid_from"].replace("Z", "+00:00"))
        if now < valid_from:
            return {"valid": False, "message": "This campaign hasn't started yet"}
    
    if campaign.get("valid_until"):
        valid_until = datetime.fromisoformat(campaign["valid_until"].replace("Z", "+00:00"))
        if now > valid_until:
            return {"valid": False, "message": "This code has expired"}
    
    # Check if already redeemed
    if qr_code.get("is_redeemed"):
        return {"valid": False, "message": "This code has already been used"}
    
    # Check if locked to another customer
    if qr_code.get("locked_to_customer") and qr_code["locked_to_customer"] != customer_id:
        return {"valid": False, "message": "This code is locked to another customer"}
    
    # Lock to customer if applicable
    if campaign.get("lock_to_first_scanner") and not qr_code.get("locked_to_customer") and customer_id:
        await db.qr_codes.update_one(
            {"id": qr_code["id"]},
            {"$set": {
                "locked_to_customer": customer_id,
                "locked_to_email": customer_email,
                "locked_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    # Return discount info
    discount_text = f"{campaign['discount_value']}%" if campaign["discount_type"] == "percentage" else f"₹{campaign['discount_value']}"
    
    return {
        "valid": True,
        "code": code_value,
        "campaign_name": campaign["name"],
        "discount_type": campaign["discount_type"],
        "discount_value": campaign["discount_value"],
        "max_discount_cap": campaign.get("max_discount_cap"),
        "min_cart_value": campaign.get("min_cart_value", 0),
        "discount_text": discount_text,
        "message": f"You got {discount_text} off!",
        "locked_to_you": qr_code.get("locked_to_customer") == customer_id or (campaign.get("lock_to_first_scanner") and customer_id)
    }

@api_router.post("/qr-code/redeem")
async def redeem_qr_code(data: Dict[str, Any]):
    """Redeem a QR code during checkout"""
    code_value = data.get("code")
    customer_id = data.get("customer_id")
    order_id = data.get("order_id")
    cart_total = data.get("cart_total", 0)
    
    if not code_value:
        raise HTTPException(status_code=400, detail="Code is required")
    
    # Find the code
    qr_code = await db.qr_codes.find_one({"code": code_value}, {"_id": 0})
    if not qr_code:
        return {"success": False, "message": "Invalid code"}
    
    # Get campaign
    campaign = await db.qr_campaigns.find_one({"id": qr_code["campaign_id"]}, {"_id": 0})
    if not campaign:
        return {"success": False, "message": "Campaign not found"}
    
    # Validate all conditions
    if not campaign.get("is_active"):
        return {"success": False, "message": "This campaign has ended"}
    
    if qr_code.get("is_redeemed"):
        return {"success": False, "message": "This code has already been used"}
    
    if qr_code.get("locked_to_customer") and qr_code["locked_to_customer"] != customer_id:
        return {"success": False, "message": "This code is locked to another customer"}
    
    # Check minimum cart value
    min_cart = campaign.get("min_cart_value", 0)
    if cart_total < min_cart:
        return {"success": False, "message": f"Minimum cart value of ₹{min_cart} required"}
    
    # Check one per customer
    if campaign.get("one_per_customer") and customer_id:
        existing = await db.qr_codes.find_one({
            "campaign_id": campaign["id"],
            "is_redeemed": True,
            "locked_to_customer": customer_id
        })
        if existing:
            return {"success": False, "message": "You have already used a code from this campaign"}
    
    # Calculate discount
    if campaign["discount_type"] == "percentage":
        discount = (cart_total * campaign["discount_value"]) / 100
        if campaign.get("max_discount_cap"):
            discount = min(discount, campaign["max_discount_cap"])
    else:
        discount = campaign["discount_value"]
    
    # Mark as redeemed
    await db.qr_codes.update_one(
        {"id": qr_code["id"]},
        {"$set": {
            "is_redeemed": True,
            "redeemed_at": datetime.now(timezone.utc).isoformat(),
            "redeemed_order_id": order_id,
            "locked_to_customer": customer_id,
            "discount_applied": discount
        }}
    )
    
    return {
        "success": True,
        "discount": discount,
        "message": f"Discount of ₹{discount:.0f} applied!"
    }

# ============= Admin Delivery Partners =============
@api_router.get("/admin/delivery-partners")
async def get_delivery_partners(admin: dict = Depends(get_admin_user)):
    partners = await db.delivery_partners.find({}, {"_id": 0}).to_list(100)
    if not partners:
        defaults = [
            {"id": "dp_delhivery", "name": "Delhivery", "code": "delhivery", "tracking_url": "https://www.delhivery.com/track/package/", "is_active": True},
            {"id": "dp_bluedart", "name": "BlueDart", "code": "bluedart", "tracking_url": "https://www.bluedart.com/tracking/", "is_active": True},
            {"id": "dp_dtdc", "name": "DTDC", "code": "dtdc", "tracking_url": "https://www.dtdc.in/trace.asp?", "is_active": True}
        ]
        for dp in defaults:
            await db.delivery_partners.insert_one(dp)
        partners = defaults
    return partners

@api_router.post("/admin/delivery-partners")
async def create_delivery_partner(partner: DeliveryPartnerCreate, admin: dict = Depends(get_admin_user)):
    dp_id = f"dp_{str(uuid.uuid4())[:8]}"
    dp_doc = {"id": dp_id, **partner.dict()}
    await db.delivery_partners.insert_one(dp_doc)
    return {"message": "Delivery partner added", "partner": {k: v for k, v in dp_doc.items() if k != '_id'}}

@api_router.put("/admin/delivery-partners/{partner_id}")
async def update_delivery_partner(partner_id: str, updates: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    await db.delivery_partners.update_one({"id": partner_id}, {"$set": updates})
    updated = await db.delivery_partners.find_one({"id": partner_id}, {"_id": 0})
    return {"message": "Delivery partner updated", "partner": updated}

@api_router.delete("/admin/delivery-partners/{partner_id}")
async def delete_delivery_partner(partner_id: str, admin: dict = Depends(get_admin_user)):
    await db.delivery_partners.delete_one({"id": partner_id})
    return {"message": "Delivery partner deleted"}

# ============= Delivery Settings =============
@api_router.get("/admin/delivery-settings")
async def get_delivery_settings(admin: dict = Depends(get_admin_user)):
    """Get delivery settings"""
    settings = await db.settings.find_one({"type": "delivery"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "delivery",
            "default_priority": "cheapest",
            "show_comparison": True,
            "allow_customer_selection": True,
            "fallback_enabled": True
        }
        await db.settings.insert_one(dict(settings))
        settings = await db.settings.find_one({"type": "delivery"}, {"_id": 0})
    return settings

@api_router.put("/admin/delivery-settings")
async def update_delivery_settings(settings: DeliverySettings, admin: dict = Depends(get_admin_user)):
    """Update delivery settings"""
    await db.settings.update_one({"type": "delivery"}, {"$set": settings.dict()}, upsert=True)
    return {"message": "Delivery settings updated"}

@api_router.post("/admin/orders/{order_id}/assign-courier")
async def assign_courier_to_order(order_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Assign a courier to an order"""
    partner_id = data.get("partner_id")
    tracking_number = data.get("tracking_number", "")
    
    # Get the delivery partner
    partner = await db.delivery_partners.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    
    # Generate tracking number if not provided
    if not tracking_number:
        tracking_number = f"{partner.get('name', 'TRK')[:3].upper()}{str(uuid.uuid4())[:8].upper()}"
    
    # Update order
    update_data = {
        "courier": partner.get("name"),
        "courier_id": partner_id,
        "tracking_number": tracking_number,
        "status": "processing",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Calculate ETA
    eta_days = partner.get("default_eta_days", 5)
    expected_delivery = (datetime.now(timezone.utc) + timedelta(days=eta_days)).isoformat()
    update_data["expected_delivery"] = expected_delivery
    
    # Add to tracking history
    tracking_event = {
        "id": str(uuid.uuid4()),
        "status": "courier_assigned",
        "description": f"Courier assigned: {partner.get('name')}",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "added_by": "admin"
    }
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": update_data, "$push": {"tracking_history": tracking_event}}
    )
    
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return {"message": "Courier assigned", "order": updated}

# ============= Courier Serviceability (Public API) =============
@api_router.get("/delivery/check-serviceability/{pincode}")
async def check_delivery_serviceability(pincode: str):
    """Check which delivery partners can serve a pincode"""
    partners = await db.delivery_partners.find({"is_active": True}, {"_id": 0}).to_list(100)
    
    available = []
    for partner in partners:
        supported = partner.get("supported_pincodes", "")
        
        # If no pincodes specified, serve all
        if not supported or supported.strip() == "":
            available.append(partner)
            continue
        
        # Check if pincode matches
        is_serviceable = False
        for code in supported.split(","):
            code = code.strip()
            if "-" in code:
                # Range like 110001-110099
                start, end = code.split("-")
                if start.isdigit() and end.isdigit() and pincode.isdigit():
                    if int(start) <= int(pincode) <= int(end):
                        is_serviceable = True
                        break
            elif code == pincode:
                is_serviceable = True
                break
        
        if is_serviceable:
            available.append(partner)
    
    # Sort by priority
    available.sort(key=lambda x: x.get("priority", 999))
    
    # Get delivery settings for sorting preference
    settings = await db.settings.find_one({"type": "delivery"}, {"_id": 0})
    if settings:
        if settings.get("default_priority") == "cheapest":
            available.sort(key=lambda x: x.get("base_rate", 9999))
        elif settings.get("default_priority") == "fastest":
            available.sort(key=lambda x: x.get("default_eta_days", 99))
    
    return {
        "pincode": pincode,
        "serviceable": len(available) > 0,
        "partners": available,
        "settings": {
            "show_comparison": settings.get("show_comparison", True) if settings else True,
            "allow_customer_selection": settings.get("allow_customer_selection", True) if settings else True
        }
    }

@api_router.post("/delivery/calculate-shipping")
async def calculate_shipping(data: Dict[str, Any]):
    """Calculate shipping cost for an order"""
    pincode = data.get("pincode")
    weight = data.get("weight", 0.5)
    order_value = data.get("order_value", 0)
    payment_method = data.get("payment_method", "prepaid")
    
    # Check serviceability
    serviceability = await check_delivery_serviceability(pincode)
    
    if not serviceability.get("serviceable"):
        return {"error": "Delivery not available for this pincode", "serviceable": False}
    
    # Calculate costs for each partner
    options = []
    for partner in serviceability.get("partners", []):
        cost = partner.get("base_rate", 0) + (weight * partner.get("per_kg_rate", 0))
        
        # Add COD charges if applicable
        if payment_method == "cod":
            if not partner.get("cod_available", True):
                continue
            cost += partner.get("cod_charges", 0)
        
        options.append({
            "partner_id": partner.get("id"),
            "partner_name": partner.get("name"),
            "delivery_type": partner.get("delivery_type", "standard"),
            "shipping_cost": round(cost, 2),
            "eta_days": partner.get("default_eta_days", 5),
            "cod_available": partner.get("cod_available", True)
        })
    
    # Sort options
    settings = await db.settings.find_one({"type": "delivery"}, {"_id": 0})
    if settings:
        if settings.get("default_priority") == "cheapest":
            options.sort(key=lambda x: x.get("shipping_cost", 9999))
        elif settings.get("default_priority") == "fastest":
            options.sort(key=lambda x: x.get("eta_days", 99))
    
    return {
        "pincode": pincode,
        "options": options,
        "recommended": options[0] if options else None
    }

# ============= CMS Pages =============
@api_router.get("/admin/cms/pages")
async def get_cms_pages(admin: dict = Depends(get_admin_user)):
    """Get all CMS pages"""
    pages = await db.cms_pages.find({}, {"_id": 0}).to_list(100)
    if not pages:
        # Create default pages with proper footer section assignments
        defaults = [
            {"slug": "about", "title": "About Us", "content": "<h2>About THE DHEET CLUB</h2><p>Built for those who move in silence.</p>", "is_published": True, "show_in_footer": True, "footer_section": "quick_links"},
            {"slug": "terms", "title": "Terms & Conditions", "content": "<h2>Terms & Conditions</h2><p>Welcome to THE DHEET CLUB. By using our website, you agree to these terms.</p>", "is_published": True, "show_in_footer": True, "footer_section": "legal"},
            {"slug": "privacy", "title": "Privacy Policy", "content": "<h2>Privacy Policy</h2><p>Your privacy is important to us.</p>", "is_published": True, "show_in_footer": True, "footer_section": "legal"},
            {"slug": "shipping", "title": "Shipping Policy", "content": "<h2>Shipping Policy</h2><p>We ship across India.</p>", "is_published": True, "show_in_footer": True, "footer_section": "legal"},
            {"slug": "returns", "title": "Returns & Refunds", "content": "<h2>Returns Policy</h2><p>Easy returns within 7 days.</p>", "is_published": True, "show_in_footer": True, "footer_section": "legal"}
        ]
        for page in defaults:
            page["id"] = f"page_{str(uuid.uuid4())[:8]}"
            page["created_at"] = datetime.now(timezone.utc).isoformat()
            await db.cms_pages.insert_one(page)
        pages = await db.cms_pages.find({}, {"_id": 0}).to_list(100)
    return pages

@api_router.get("/admin/cms/pages/{page_id}")
async def get_cms_page(page_id: str, admin: dict = Depends(get_admin_user)):
    """Get a single CMS page"""
    page = await db.cms_pages.find_one({"id": page_id}, {"_id": 0})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    return page

@api_router.post("/admin/cms/pages")
async def create_cms_page(page: CMSPage, admin: dict = Depends(get_admin_user)):
    """Create a new CMS page"""
    page_id = f"page_{str(uuid.uuid4())[:8]}"
    page_doc = {"id": page_id, **page.dict(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.cms_pages.insert_one(page_doc)
    return {"message": "Page created", "page": {k: v for k, v in page_doc.items() if k != '_id'}}

@api_router.put("/admin/cms/pages/{page_id}")
async def update_cms_page(page_id: str, page: CMSPage, admin: dict = Depends(get_admin_user)):
    """Update a CMS page"""
    await db.cms_pages.update_one({"id": page_id}, {"$set": {**page.dict(), "updated_at": datetime.now(timezone.utc).isoformat()}})
    updated = await db.cms_pages.find_one({"id": page_id}, {"_id": 0})
    return {"message": "Page updated", "page": updated}

@api_router.delete("/admin/cms/pages/{page_id}")
async def delete_cms_page(page_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a CMS page"""
    await db.cms_pages.delete_one({"id": page_id})
    return {"message": "Page deleted"}

# Public list of published pages (for footer)
@api_router.get("/pages")
async def get_public_pages():
    """Get all published CMS pages"""
    pages = await db.cms_pages.find({"is_published": True}, {"_id": 0}).to_list(100)
    return pages

# Public CMS page access
@api_router.get("/pages/{slug}")
async def get_public_page(slug: str):
    """Get a published CMS page by slug"""
    page = await db.cms_pages.find_one({"slug": slug, "is_published": True}, {"_id": 0})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    return page

# ============= Homepage Banners =============
# ============= Enhanced Visual Banner Builder APIs =============
@api_router.get("/admin/banners")
async def get_banners(admin: dict = Depends(get_admin_user)):
    """Get all banners (enhanced visual builder format)"""
    banners = await db.visual_banners.find({}, {"_id": 0}).sort("priority", 1).to_list(50)
    return banners

@api_router.post("/admin/banners")
async def create_banner(banner_data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a new enhanced visual banner"""
    banner_id = f"banner_{str(uuid.uuid4())[:8]}"
    # Override the client-generated ID if it's a temp ID
    if banner_data.get("id", "").startswith("banner_"):
        banner_data["id"] = banner_id
    else:
        banner_data["id"] = banner_id
    
    banner_data["created_at"] = datetime.now(timezone.utc).isoformat()
    banner_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.visual_banners.insert_one({**banner_data})
    await log_admin_activity(admin.get("email", "admin"), "banner_created", f"Created banner: {banner_data.get('name', banner_id)}")
    
    return {"message": "Banner created", "id": banner_id, "banner": banner_data}

@api_router.put("/admin/banners/{banner_id}")
async def update_banner(banner_id: str, banner_data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update an enhanced visual banner"""
    banner_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    # Don't allow changing the ID
    if "id" in banner_data and banner_data["id"] != banner_id:
        banner_data["id"] = banner_id
    
    await db.visual_banners.update_one({"id": banner_id}, {"$set": banner_data}, upsert=True)
    updated = await db.visual_banners.find_one({"id": banner_id}, {"_id": 0})
    await log_admin_activity(admin.get("email", "admin"), "banner_updated", f"Updated banner: {banner_data.get('name', banner_id)}")
    
    return {"message": "Banner updated", "banner": updated}

@api_router.delete("/admin/banners/{banner_id}")
async def delete_banner(banner_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a banner"""
    banner = await db.visual_banners.find_one({"id": banner_id}, {"_id": 0})
    await db.visual_banners.delete_one({"id": banner_id})
    await log_admin_activity(admin.get("email", "admin"), "banner_deleted", f"Deleted banner: {banner.get('name', banner_id) if banner else banner_id}")
    return {"message": "Banner deleted"}

@api_router.put("/admin/banners/reorder")
async def reorder_banners(order: List[str], admin: dict = Depends(get_admin_user)):
    """Reorder banners by priority"""
    for i, banner_id in enumerate(order):
        await db.visual_banners.update_one({"id": banner_id}, {"$set": {"priority": i + 1}})
    return {"message": "Banners reordered"}

# Banner Media Upload
@api_router.post("/admin/banner-media/upload")
async def upload_banner_media(
    file: UploadFile = File(...),
    type: str = Form("image"),
    device: str = Form("desktop"),
    admin: dict = Depends(get_admin_user)
):
    """Upload media for banner builder (images/videos)"""
    # Validate file type
    content_type = file.content_type or ""
    is_image = content_type.startswith("image/")
    is_video = content_type.startswith("video/")
    
    if type == "image" and not is_image:
        raise HTTPException(status_code=400, detail="Please upload an image file")
    if type == "video" and not is_video:
        raise HTTPException(status_code=400, detail="Please upload a video file")
    
    # Read and validate size
    contents = await file.read()
    max_size = 15 * 1024 * 1024 if is_video else 5 * 1024 * 1024
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large. Max size: {'15MB' if is_video else '5MB'}")
    
    # Generate unique filename
    ext = file.filename.split(".")[-1] if file.filename else ("mp4" if is_video else "jpg")
    filename = f"banner_{device}_{uuid.uuid4().hex[:12]}.{ext}"
    
    # Save to uploads directory
    upload_dir = ROOT_DIR / "uploads" / "banners"
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = upload_dir / filename
    with open(file_path, "wb") as f:
        f.write(contents)
    
    # Return the URL (relative path)
    url = f"/api/uploads/banners/{filename}"
    
    await log_admin_activity(admin.get("email", "admin"), "banner_media_uploaded", f"Uploaded {type} for {device}: {filename}")
    
    return {"url": url, "filename": filename, "type": type, "device": device, "size": len(contents)}

# Serve uploaded banner media
@api_router.get("/uploads/banners/{filename}")
async def serve_banner_media(filename: str):
    """Serve uploaded banner media files"""
    from fastapi.responses import FileResponse
    file_path = ROOT_DIR / "uploads" / "banners" / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Determine content type
    ext = filename.split(".")[-1].lower()
    content_types = {
        "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
        "gif": "image/gif", "webp": "image/webp", "svg": "image/svg+xml",
        "mp4": "video/mp4", "webm": "video/webm", "mov": "video/quicktime"
    }
    content_type = content_types.get(ext, "application/octet-stream")
    
    return FileResponse(file_path, media_type=content_type)

# Public banners API (enhanced)
@api_router.get("/banners")
async def get_public_banners():
    """Get active banners for homepage (enhanced format)"""
    banners = await db.visual_banners.find({"is_active": True}, {"_id": 0}).sort("priority", 1).to_list(10)
    return banners

# Legacy banner support (backward compatible)
@api_router.get("/legacy-banners")
async def get_legacy_banners():
    """Get legacy format banners"""
    banners = await db.banners.find({"is_active": True}, {"_id": 0}).sort("display_order", 1).to_list(10)
    return banners

# ============= Sale Settings =============
@api_router.get("/admin/sale-settings")
async def get_sale_settings(admin: dict = Depends(get_admin_user)):
    """Get sale settings"""
    settings = await db.settings.find_one({"type": "sale"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "sale",
            "sale_enabled": False,
            "sale_title": "SALE",
            "sale_badge_text": "SALE",
            "default_discount_type": "percentage",
            "default_discount_value": 0,
            "sale_start_date": None,
            "sale_end_date": None
        }
        await db.settings.insert_one(dict(settings))
        settings = await db.settings.find_one({"type": "sale"}, {"_id": 0})
    return settings

@api_router.put("/admin/sale-settings")
async def update_sale_settings(settings: SaleSettings, admin: dict = Depends(get_admin_user)):
    """Update sale settings"""
    await db.settings.update_one({"type": "sale"}, {"$set": settings.dict()}, upsert=True)
    return {"message": "Sale settings updated"}

# Public sale info
@api_router.get("/sale-info")
async def get_public_sale_info():
    """Get sale info for frontend"""
    settings = await db.settings.find_one({"type": "sale"}, {"_id": 0})
    if not settings or not settings.get("sale_enabled"):
        return {"sale_active": False}
    
    # Check if within date range
    now = datetime.now(timezone.utc).isoformat()
    if settings.get("sale_start_date") and now < settings["sale_start_date"]:
        return {"sale_active": False}
    if settings.get("sale_end_date") and now > settings["sale_end_date"]:
        return {"sale_active": False}
    
    return {
        "sale_active": True,
        "sale_title": settings.get("sale_title", "SALE"),
        "sale_badge_text": settings.get("sale_badge_text", "SALE"),
        "default_discount_type": settings.get("default_discount_type"),
        "default_discount_value": settings.get("default_discount_value")
    }

# ============= Hero SEO Settings =============
@api_router.get("/admin/hero-seo")
async def get_hero_seo(admin: dict = Depends(get_admin_user)):
    """Get hero SEO settings"""
    settings = await db.settings.find_one({"type": "hero_seo"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "hero_seo",
            "h1_text": "PREMIUM T-SHIRTS FOR MEN",
            "h2_text": "Silent by design. Dheet by nature.",
            "seo_paragraph": "Shop premium oversized t-shirts, regular fit essentials, and statement typography tees at THE DHEET CLUB. Free shipping across India.",
            "show_on_desktop": True,
            "show_on_mobile": True,
            "linked_categories": []
        }
        await db.settings.insert_one(dict(settings))
        settings = await db.settings.find_one({"type": "hero_seo"}, {"_id": 0})
    return settings

@api_router.put("/admin/hero-seo")
async def update_hero_seo(settings: HeroSEO, admin: dict = Depends(get_admin_user)):
    """Update hero SEO settings"""
    await db.settings.update_one({"type": "hero_seo"}, {"$set": settings.dict()}, upsert=True)
    return {"message": "Hero SEO settings updated"}

# Public hero SEO
@api_router.get("/hero-content")
async def get_hero_content():
    """Get hero content for homepage"""
    settings = await db.settings.find_one({"type": "hero_seo"}, {"_id": 0})
    if not settings:
        return {
            "h1_text": "PREMIUM T-SHIRTS FOR MEN",
            "h2_text": "Silent by design. Dheet by nature.",
            "seo_paragraph": "",
            "show_on_desktop": True,
            "show_on_mobile": True,
            "linked_categories": []
        }
    
    # Get linked category details
    categories = []
    if settings.get("linked_categories"):
        for cat_id in settings["linked_categories"]:
            cat = await db.categories.find_one({"id": cat_id, "is_active": True}, {"_id": 0, "id": 1, "name": 1})
            if cat:
                categories.append(cat)
    settings["categories"] = categories
    return settings

# ============= Copyright Settings =============
@api_router.get("/admin/copyright-settings")
async def get_copyright_settings(admin: dict = Depends(get_admin_user)):
    """Get copyright settings"""
    settings = await db.settings.find_one({"type": "copyright"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "copyright",
            "enabled": True,
            "year_mode": "auto",  # auto or manual
            "manual_year": 2026,
            "brand_name": "THE DHEET CLUB",
            "custom_text": "",  # Optional custom format
            "show_all_rights": True
        }
    return settings

@api_router.put("/admin/copyright-settings")
async def update_copyright_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update copyright settings"""
    settings["type"] = "copyright"
    await db.settings.update_one({"type": "copyright"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "copyright_updated", "Copyright settings updated")
    return {"message": "Copyright settings updated"}

@api_router.get("/copyright")
async def get_copyright():
    """Get copyright text for frontend"""
    settings = await db.settings.find_one({"type": "copyright"}, {"_id": 0, "type": 0})
    if not settings:
        settings = {
            "enabled": True,
            "year_mode": "auto",
            "manual_year": 2026,
            "brand_name": "THE DHEET CLUB",
            "custom_text": "",
            "show_all_rights": True
        }
    
    if not settings.get("enabled", True):
        return {"text": "", "enabled": False}
    
    # Determine year
    if settings.get("year_mode") == "manual":
        year = settings.get("manual_year", 2026)
    else:
        year = datetime.now(timezone.utc).year
    
    # Build copyright text
    brand = settings.get("brand_name", "THE DHEET CLUB")
    
    if settings.get("custom_text"):
        text = settings["custom_text"].replace("{year}", str(year)).replace("{brand}", brand)
    else:
        text = f"© {year} {brand}"
        if settings.get("show_all_rights", True):
            text += ". All rights reserved."
    
    return {"text": text, "enabled": True, "year": year, "brand": brand}

# ============= Announcement Bar Settings =============
@api_router.get("/admin/announcement-settings")
async def get_announcement_settings(admin: dict = Depends(get_admin_user)):
    """Get announcement bar settings"""
    settings = await db.settings.find_one({"type": "announcement"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "announcement",
            "enabled": False,
            "messages": [
                {"id": "ann_1", "text": "Free Shipping on orders above ₹999", "link": "", "is_active": True}
            ],
            "background_color": "#0E0E0E",
            "text_color": "#EDE9E2",
            "auto_scroll": True,
            "scroll_speed": 5,
            "height": 40,
            "font_size_desktop": 14,
            "font_size_mobile": 12,
            "show_on_pages": ["all"]  # all, home, shop, product
        }
    return settings

@api_router.put("/admin/announcement-settings")
async def update_announcement_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update announcement bar settings"""
    settings["type"] = "announcement"
    await db.settings.update_one({"type": "announcement"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "announcement_updated", "Announcement bar updated")
    return {"message": "Announcement settings updated"}

@api_router.get("/announcement")
async def get_announcement():
    """Get active announcement for frontend"""
    settings = await db.settings.find_one({"type": "announcement"}, {"_id": 0, "type": 0})
    if not settings or not settings.get("enabled", False):
        return {"enabled": False, "messages": []}
    
    active_messages = [m for m in settings.get("messages", []) if m.get("is_active", True)]
    return {
        "enabled": True,
        "messages": active_messages,
        "background_color": settings.get("background_color", "#0E0E0E"),
        "text_color": settings.get("text_color", "#EDE9E2"),
        "auto_scroll": settings.get("auto_scroll", True),
        "scroll_speed": settings.get("scroll_speed", 5),
        "height": settings.get("height", 40),
        "font_size_desktop": settings.get("font_size_desktop", 14),
        "font_size_mobile": settings.get("font_size_mobile", 12)
    }

# ============= Grid Preset Settings =============
@api_router.get("/admin/grid-settings")
async def get_grid_settings(admin: dict = Depends(get_admin_user)):
    """Get grid preset settings"""
    settings = await db.settings.find_one({"type": "grid"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "grid",
            "presets": {
                "compact": {"columns_desktop": 4, "columns_tablet": 3, "columns_mobile": 2, "gap": 12, "image_ratio": "3:4"},
                "balanced": {"columns_desktop": 3, "columns_tablet": 2, "columns_mobile": 2, "gap": 16, "image_ratio": "4:5"},
                "spacious": {"columns_desktop": 2, "columns_tablet": 2, "columns_mobile": 1, "gap": 24, "image_ratio": "1:1"},
                "gallery": {"columns_desktop": 4, "columns_tablet": 3, "columns_mobile": 2, "gap": 8, "image_ratio": "1:1"}
            },
            "active_preset_desktop": "balanced",
            "active_preset_tablet": "balanced",
            "active_preset_mobile": "compact"
        }
    return settings

@api_router.put("/admin/grid-settings")
async def update_grid_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update grid settings"""
    settings["type"] = "grid"
    await db.settings.update_one({"type": "grid"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "grid_updated", "Grid settings updated")
    return {"message": "Grid settings updated"}

@api_router.get("/grid-settings")
async def get_public_grid_settings():
    """Get grid settings for frontend"""
    settings = await db.settings.find_one({"type": "grid"}, {"_id": 0, "type": 0})
    if not settings:
        return {
            "presets": {
                "compact": {"columns_desktop": 4, "columns_tablet": 3, "columns_mobile": 2, "gap": 12, "image_ratio": "3:4"},
                "balanced": {"columns_desktop": 3, "columns_tablet": 2, "columns_mobile": 2, "gap": 16, "image_ratio": "4:5"},
                "spacious": {"columns_desktop": 2, "columns_tablet": 2, "columns_mobile": 1, "gap": 24, "image_ratio": "1:1"}
            },
            "active_preset_desktop": "balanced",
            "active_preset_tablet": "balanced",
            "active_preset_mobile": "compact"
        }
    return settings

# ============= Header Settings =============
@api_router.get("/admin/header-settings")
async def get_header_settings(admin: dict = Depends(get_admin_user)):
    """Get header size settings"""
    settings = await db.settings.find_one({"type": "header"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "header",
            "height_desktop": 70,
            "height_mobile": 60,
            "logo_max_height_desktop": 40,
            "logo_max_height_mobile": 32,
            "padding_x_desktop": 32,
            "padding_x_mobile": 16,
            "sticky": True,
            "transparent_on_home": False,
            "background_color": "#0E0E0E",
            "text_color": "#EDE9E2"
        }
    return settings

@api_router.put("/admin/header-settings")
async def update_header_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update header settings"""
    settings["type"] = "header"
    await db.settings.update_one({"type": "header"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "header_updated", "Header settings updated")
    return {"message": "Header settings updated"}

@api_router.get("/header-settings")
async def get_public_header_settings():
    """Get header settings for frontend"""
    settings = await db.settings.find_one({"type": "header"}, {"_id": 0, "type": 0})
    if not settings:
        return {
            "height_desktop": 70,
            "height_mobile": 60,
            "logo_max_height_desktop": 40,
            "logo_max_height_mobile": 32,
            "padding_x_desktop": 32,
            "padding_x_mobile": 16,
            "sticky": True,
            "transparent_on_home": False,
            "background_color": "#0E0E0E",
            "text_color": "#EDE9E2"
        }
    return settings

# ============= Homepage CMS Management =============
def get_default_homepage_sections():
    """Return default homepage sections structure"""
    return [
        {
            "id": "hero_banner",
            "type": "hero_banner",
            "name": "Hero Banner",
            "enabled": True,
            "order": 0,
            "settings": {
                "background_type": "image",
                "background_color": "#0E0E0E",
                "gradient_start": "#0E0E0E",
                "gradient_end": "#1a1a1a",
                "gradient_direction": "to bottom",
                "image_url": "",
                "video_url": "",
                "mobile_image_url": "",
                "overlay_color": "#000000",
                "overlay_opacity": 20,
                "height_desktop": 80,
                "height_tablet": 70,
                "height_mobile": 60,
                "padding_desktop": "80px 40px",
                "padding_tablet": "60px 30px",
                "padding_mobile": "40px 20px"
            },
            "content": {
                "heading": "Premium T-Shirts for Men",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 72,
                "heading_font_size_tablet": 48,
                "heading_font_size_mobile": 32,
                "heading_font_weight": "800",
                "heading_color": "#EDE9E2",
                "heading_alignment": "center",
                "heading_letter_spacing": "-0.02em",
                "heading_line_height": "0.95",
                "subheading": "Silent Power",
                "subheading_font_family": "Manrope",
                "subheading_font_size_desktop": 18,
                "subheading_font_size_tablet": 16,
                "subheading_font_size_mobile": 14,
                "subheading_font_weight": "400",
                "subheading_color": "#7A7A7A",
                "subheading_alignment": "center",
                "subheading_letter_spacing": "0.2em",
                "description": "",
                "description_show_desktop": True,
                "description_show_mobile": False
            },
            "button": {
                "enabled": True,
                "text": "Explore Collection",
                "link": "/shop",
                "link_type": "internal",
                "style": "filled",
                "bg_color": "#EDE9E2",
                "text_color": "#0E0E0E",
                "border_color": "#EDE9E2",
                "hover_bg_color": "#CFC6B8",
                "hover_text_color": "#0E0E0E",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "font_size": 14,
                "font_weight": "700",
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        },
        {
            "id": "featured_products",
            "type": "product_grid",
            "name": "Featured Products",
            "enabled": True,
            "order": 1,
            "settings": {
                "background_type": "solid",
                "background_color": "#EDE9E2",
                "padding_desktop": "128px 32px",
                "padding_tablet": "80px 24px",
                "padding_mobile": "64px 16px",
                "max_width": 1400
            },
            "content": {
                "heading": "Featured",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 56,
                "heading_font_size_tablet": 40,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "left",
                "subheading": "First Strike Collection",
                "subheading_color": "#7A7A7A",
                "product_source": "featured",
                "product_limit": 3,
                "columns_desktop": 3,
                "columns_tablet": 2,
                "columns_mobile": 1
            },
            "button": {
                "enabled": True,
                "text": "View All",
                "link": "/shop",
                "style": "outline",
                "bg_color": "transparent",
                "text_color": "#0E0E0E",
                "border_color": "#0E0E0E",
                "hover_bg_color": "#0E0E0E",
                "hover_text_color": "#EDE9E2",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        },
        {
            "id": "brand_statement",
            "type": "text_statement",
            "name": "Brand Statement",
            "enabled": True,
            "order": 2,
            "settings": {
                "background_type": "solid",
                "background_color": "#CFC6B8",
                "padding_desktop": "128px 32px",
                "padding_tablet": "80px 24px",
                "padding_mobile": "64px 16px"
            },
            "content": {
                "heading": "No Validation\nRequired",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 48,
                "heading_font_size_tablet": 36,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "center",
                "subheading": "Built for those who move in silence.\nStand your ground. Built different.",
                "subheading_font_family": "Manrope",
                "subheading_font_size_desktop": 20,
                "subheading_font_size_tablet": 18,
                "subheading_font_size_mobile": 16,
                "subheading_font_weight": "300",
                "subheading_color": "#7A7A7A",
                "subheading_alignment": "center"
            },
            "button": {
                "enabled": False
            }
        },
        {
            "id": "bestsellers",
            "type": "product_grid",
            "name": "Bestsellers",
            "enabled": True,
            "order": 3,
            "settings": {
                "background_type": "solid",
                "background_color": "#EDE9E2",
                "padding_desktop": "128px 32px",
                "padding_tablet": "80px 24px",
                "padding_mobile": "64px 16px",
                "max_width": 1400
            },
            "content": {
                "heading": "Bestsellers",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 56,
                "heading_font_size_tablet": 40,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "left",
                "subheading": "Most Wanted",
                "subheading_color": "#7A7A7A",
                "product_source": "bestseller",
                "product_limit": 3,
                "columns_desktop": 3,
                "columns_tablet": 2,
                "columns_mobile": 1
            },
            "button": {
                "enabled": True,
                "text": "Shop All",
                "link": "/shop",
                "style": "outline",
                "bg_color": "transparent",
                "text_color": "#0E0E0E",
                "border_color": "#0E0E0E",
                "hover_bg_color": "#0E0E0E",
                "hover_text_color": "#EDE9E2",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        },
        {
            "id": "cta_banner",
            "type": "cta_banner",
            "name": "CTA Banner",
            "enabled": True,
            "order": 4,
            "settings": {
                "background_type": "solid",
                "background_color": "#0E0E0E",
                "image_url": "",
                "overlay_color": "#000000",
                "overlay_opacity": 0,
                "padding_desktop": "96px 32px",
                "padding_tablet": "64px 24px",
                "padding_mobile": "48px 16px"
            },
            "content": {
                "heading": "Join The Club",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 40,
                "heading_font_size_tablet": 32,
                "heading_font_size_mobile": 24,
                "heading_font_weight": "700",
                "heading_color": "#EDE9E2",
                "heading_alignment": "center",
                "subheading": "Get exclusive drops & early access",
                "subheading_color": "#7A7A7A",
                "subheading_alignment": "center"
            },
            "button": {
                "enabled": True,
                "text": "Shop Now",
                "link": "/shop",
                "style": "filled",
                "bg_color": "#EDE9E2",
                "text_color": "#0E0E0E",
                "border_color": "#EDE9E2",
                "hover_bg_color": "#CFC6B8",
                "hover_text_color": "#0E0E0E",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        }
    ]

@api_router.get("/admin/homepage-sections")
async def get_homepage_sections(admin: dict = Depends(get_admin_user)):
    """Get all homepage sections for admin"""
    sections = await db.homepage_sections.find({}, {"_id": 0}).sort("order", 1).to_list(100)
    if not sections:
        # Initialize with defaults
        defaults = get_default_homepage_sections()
        for section in defaults:
            await db.homepage_sections.insert_one({**section})
        return defaults
    return sections

@api_router.put("/admin/homepage-sections/{section_id}")
async def update_homepage_section(section_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update a specific homepage section"""
    data["id"] = section_id
    await db.homepage_sections.update_one({"id": section_id}, {"$set": data}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_updated", f"Updated section: {section_id}")
    return {"message": "Section updated"}

@api_router.post("/admin/homepage-sections")
async def create_homepage_section(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a new homepage section"""
    section_id = f"section_{uuid.uuid4().hex[:8]}"
    data["id"] = section_id
    # Get highest order
    highest = await db.homepage_sections.find_one(sort=[("order", -1)])
    data["order"] = (highest.get("order", 0) + 1) if highest else 0
    await db.homepage_sections.insert_one({**data})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_created", f"Created section: {data.get('name', section_id)}")
    return {"message": "Section created", "id": section_id}

@api_router.delete("/admin/homepage-sections/{section_id}")
async def delete_homepage_section(section_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a homepage section"""
    await db.homepage_sections.delete_one({"id": section_id})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_deleted", f"Deleted section: {section_id}")
    return {"message": "Section deleted"}

@api_router.put("/admin/homepage-sections-reorder")
async def reorder_homepage_sections(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Reorder homepage sections"""
    section_ids = data.get("section_ids", [])
    for idx, section_id in enumerate(section_ids):
        await db.homepage_sections.update_one({"id": section_id}, {"$set": {"order": idx}})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_reordered", "Homepage sections reordered")
    return {"message": "Sections reordered"}

@api_router.post("/admin/homepage-versions")
async def save_homepage_version(admin: dict = Depends(get_admin_user)):
    """Save current homepage as a version for rollback"""
    sections = await db.homepage_sections.find({}, {"_id": 0}).to_list(100)
    version = {
        "id": f"ver_{uuid.uuid4().hex[:8]}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin.get("email", "super_admin"),
        "sections": sections
    }
    await db.homepage_versions.insert_one({**version})
    
    # Keep only last 10 versions
    versions = await db.homepage_versions.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    if len(versions) > 10:
        for old_version in versions[10:]:
            await db.homepage_versions.delete_one({"id": old_version["id"]})
    
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_version_saved", f"Saved version: {version['id']}")
    return {"message": "Version saved", "version_id": version["id"]}

@api_router.get("/admin/homepage-versions")
async def get_homepage_versions(admin: dict = Depends(get_admin_user)):
    """Get homepage version history"""
    versions = await db.homepage_versions.find({}, {"_id": 0, "sections": 0}).sort("created_at", -1).to_list(10)
    return versions

@api_router.post("/admin/homepage-versions/{version_id}/restore")
async def restore_homepage_version(version_id: str, admin: dict = Depends(get_admin_user)):
    """Restore a previous homepage version"""
    version = await db.homepage_versions.find_one({"id": version_id}, {"_id": 0})
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    
    # Save current as a version before restoring
    await save_homepage_version(admin)
    
    # Delete current sections and restore
    await db.homepage_sections.delete_many({})
    for section in version.get("sections", []):
        await db.homepage_sections.insert_one({**section})
    
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_restored", f"Restored to version: {version_id}")
    return {"message": "Homepage restored"}

@api_router.get("/homepage")
async def get_public_homepage():
    """Get homepage sections for public frontend - supports both old and new format"""
    # Check for new Homepage Manager sections first
    new_sections = await db.homepage_manager_sections.find({"is_active": True}, {"_id": 0}).sort("priority", 1).to_list(100)
    if new_sections:
        return new_sections
    
    # Fallback to old format sections
    sections = await db.homepage_sections.find({"enabled": True}, {"_id": 0}).sort("order", 1).to_list(100)
    if not sections:
        return get_default_homepage_sections()
    return sections

# ============= NEW Homepage Manager APIs (Single Source of Truth) =============
@api_router.get("/homepage/sections")
async def get_homepage_manager_sections():
    """Get all homepage sections for frontend - NEW FORMAT from Homepage Manager"""
    sections = await db.homepage_manager_sections.find({"is_active": True}, {"_id": 0}).sort("priority", 1).to_list(100)
    return sections

@api_router.get("/admin/homepage/sections")
async def admin_get_homepage_manager_sections(admin: dict = Depends(get_admin_user)):
    """Get all homepage sections for admin including inactive"""
    sections = await db.homepage_manager_sections.find({}, {"_id": 0}).sort("priority", 1).to_list(100)
    return sections

@api_router.put("/admin/homepage/sections")
async def admin_update_all_homepage_sections(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Save all homepage sections at once (bulk save from Homepage Manager)"""
    sections = data.get("sections", [])
    
    # Clear existing and insert all new
    await db.homepage_manager_sections.delete_many({})
    
    for idx, section in enumerate(sections):
        section["priority"] = idx
        section["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.homepage_manager_sections.insert_one({**section})
    
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_sections_updated", f"Updated {len(sections)} sections")
    return {"message": f"Saved {len(sections)} sections"}

@api_router.post("/admin/homepage/section")
async def admin_create_homepage_section(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a single new homepage section"""
    section_id = data.get("id") or f"section_{uuid.uuid4().hex[:12]}"
    
    # Get highest priority
    highest = await db.homepage_manager_sections.find_one(sort=[("priority", -1)])
    priority = (highest.get("priority", 0) + 1) if highest else 0
    
    data["id"] = section_id
    data["priority"] = priority
    data["created_at"] = datetime.now(timezone.utc).isoformat()
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.homepage_manager_sections.insert_one({**data})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_created", f"Created: {data.get('name', section_id)}")
    
    return {"message": "Section created", "section_id": section_id}

@api_router.put("/admin/homepage/section/{section_id}")
async def admin_update_single_section(section_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update a single homepage section"""
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.homepage_manager_sections.update_one({"id": section_id}, {"$set": data}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_updated", f"Updated: {section_id}")
    return {"message": "Section updated"}

@api_router.delete("/admin/homepage/section/{section_id}")
async def admin_delete_homepage_section(section_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a homepage section"""
    await db.homepage_manager_sections.delete_one({"id": section_id})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_deleted", f"Deleted: {section_id}")
    return {"message": "Section deleted"}

@api_router.post("/admin/homepage/media/upload")
async def upload_homepage_media(file: UploadFile = File(...), type: str = Form("image"), device: str = Form("desktop")):
    """Upload media (image/video) for homepage sections with validation and optimization"""
    if not file:
        raise HTTPException(status_code=400, detail="No file provided")
    
    # Validate file type
    content_type = file.content_type or ""
    is_video = content_type.startswith("video/") or file.filename.endswith(('.mp4', '.webm', '.mov'))
    is_image = content_type.startswith("image/") or file.filename.endswith(('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'))
    
    if not is_video and not is_image:
        raise HTTPException(status_code=400, detail="File must be an image or video")
    
    # Read file contents
    contents = await file.read()
    original_size = len(contents)
    
    # Videos: only apply reasonable size limit (100MB)
    if is_video:
        max_size = 100 * 1024 * 1024  # 100MB for videos
        if original_size > max_size:
            raise HTTPException(status_code=400, detail=f"Video too large. Max: 100MB")
    
    # For images: NO restrictions - accept any size/ratio and auto-adjust
    if is_image:
        ext = Path(file.filename).suffix.lower() if file.filename else '.jpg'
        # Accept all common image formats
        allowed_formats = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tiff', '.tif']
        if ext not in allowed_formats:
            ext = '.jpg'  # Default to jpg if unknown
        
        try:
            img = Image.open(io.BytesIO(contents))
            width, height = img.size
            original_ratio = width / height if height > 0 else 1
            
            # Determine optimal display strategy based on aspect ratio
            # Target: 16:9 (1.778) for hero display
            target_ratio = 16 / 9
            
            # Intelligent auto-adjustment strategy
            if original_ratio >= 1.5:
                # Wide/landscape image - use object-cover, may crop top/bottom
                display_strategy = "cover"
                crop_needed = False
            elif original_ratio >= 1.0:
                # Slightly wide - smart crop to 16:9
                display_strategy = "smart-crop"
                crop_needed = True
            else:
                # Portrait/square image - smart crop with center focus
                display_strategy = "smart-crop"
                crop_needed = True
            
            # Smart crop to 16:9 if needed (center-weighted)
            if crop_needed and width > 0 and height > 0:
                if original_ratio > target_ratio:
                    # Image is wider than target - crop sides
                    new_width = int(height * target_ratio)
                    left = (width - new_width) // 2
                    img = img.crop((left, 0, left + new_width, height))
                else:
                    # Image is taller than target - crop top/bottom (favor upper portion for faces)
                    new_height = int(width / target_ratio)
                    top = (height - new_height) // 3  # Bias toward top for face preservation
                    img = img.crop((0, top, width, top + new_height))
                width, height = img.size
            
            # Optimize and resize for responsive delivery
            output_format = 'WEBP'
            quality = 85
            
            # Target sizes for responsive variants
            target_widths = {
                'desktop': 1920,
                'tablet': 1024,
                'mobile': 640
            }
            
            target_width = target_widths.get(device, 1920)
            
            # Don't upscale - only downscale if needed
            if width > target_width:
                new_height = int(height * (target_width / width))
                img = img.resize((target_width, new_height), Image.Resampling.LANCZOS)
                optimized = True
                width, height = img.size
            
            # Convert RGBA to RGB for WEBP/JPEG
            if img.mode in ('RGBA', 'LA', 'P'):
                background = Image.new('RGB', img.size, (14, 14, 14))  # dheet-black
                if img.mode == 'P':
                    img = img.convert('RGBA')
                background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
                img = background
            elif img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Compress and save
            output = io.BytesIO()
            img.save(output, format=output_format, quality=quality, optimize=True)
            contents = output.getvalue()
            ext = '.webp'
            optimized = True
            
        except HTTPException:
            raise
        except Exception as e:
            logging.error(f"Image processing error: {e}")
            # Fall back to original if processing fails
            ext = Path(file.filename).suffix.lower() if file.filename else '.jpg'
    else:
        ext = Path(file.filename).suffix.lower() if file.filename else '.mp4'
    
    # Generate unique filename
    filename = f"hero_{device}_{uuid.uuid4().hex[:12]}{ext}"
    
    # Save to uploads directory
    upload_dir = ROOT_DIR / "uploads" / "homepage"
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = upload_dir / filename
    with open(file_path, "wb") as f:
        f.write(contents)
    
    # Generate URL - use relative path
    url = f"/api/uploads/homepage/{filename}"
    
    return {
        "url": url,
        "filename": filename,
        "type": "video" if is_video else "image",
        "size": len(contents),
        "originalSize": original_size,
        "device": device,
        "optimized": is_image,
        "dimensions": {"width": width, "height": height} if is_image else None
    }

@api_router.get("/uploads/homepage/{filename}")
async def serve_homepage_media(filename: str):
    """Serve uploaded homepage media files with optimized caching"""
    from fastapi.responses import FileResponse
    file_path = ROOT_DIR / "uploads" / "homepage" / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Determine content type
    ext = file_path.suffix.lower()
    content_types = {
        '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
        '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
        '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'
    }
    content_type = content_types.get(ext, 'application/octet-stream')
    
    # Optimized cache headers for hero images
    # Long cache with immutable for fingerprinted filenames
    headers = {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Vary": "Accept-Encoding",
        "X-Content-Type-Options": "nosniff"
    }
    
    return FileResponse(file_path, media_type=content_type, headers=headers)

# Advanced hero image upload with quality scoring and responsive variants
@api_router.post("/admin/homepage/hero/upload-advanced")
async def upload_hero_image_advanced(
    file: UploadFile = File(...),
    admin: dict = Depends(get_admin_user)
):
    """
    Advanced hero image upload with:
    - NO restrictions - accepts any size/ratio
    - Intelligent auto-adjustment and cropping
    - Auto-compression and optimization
    - Responsive variant generation (desktop, tablet, mobile)
    - Quality scoring
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file provided")
    
    contents = await file.read()
    original_size = len(contents)
    
    # No size restrictions - accept any image size
    
    # Accept any image format
    ext = Path(file.filename).suffix.lower() if file.filename else '.jpg'
    if ext not in ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tiff', '.tif']:
        ext = '.jpg'
    
    try:
        img = Image.open(io.BytesIO(contents))
        width, height = img.size
        original_ratio = width / height if height > 0 else 1
        
        # Intelligent auto-adjustment - NO rejection, only smart processing
        target_ratio = 16 / 9  # Hero target ratio
        
        # Determine display strategy
        if original_ratio >= 1.5:
            matched_ratio = {"name": "Wide", "description": "Landscape - optimized for hero display"}
        elif original_ratio >= 1.0:
            matched_ratio = {"name": "Standard", "description": "Auto-cropped to 16:9"}
        else:
            matched_ratio = {"name": "Portrait", "description": "Smart-cropped with center focus"}
        
        # Smart crop to 16:9 for consistent hero display
        if width > 0 and height > 0:
            if original_ratio > target_ratio:
                # Wider than target - crop sides (center)
                new_width = int(height * target_ratio)
                left = (width - new_width) // 2
                img = img.crop((left, 0, left + new_width, height))
            elif original_ratio < target_ratio:
                # Taller than target - crop top/bottom (favor upper for faces)
                new_height = int(width / target_ratio)
                top = (height - new_height) // 3
                img = img.crop((0, top, width, top + new_height))
            width, height = img.size
        
        # Calculate quality score (0-100)
        quality_score = calculate_image_quality_score(img)
        
        # Generate responsive variants
        variants = {}
        device_configs = {
            'desktop': {'width': 1920, 'quality': 85},
            'tablet': {'width': 1024, 'quality': 82},
            'mobile': {'width': 640, 'quality': 78}
        }
        
        upload_dir = ROOT_DIR / "uploads" / "homepage"
        upload_dir.mkdir(parents=True, exist_ok=True)
        
        base_id = uuid.uuid4().hex[:12]
        
        for device, config in device_configs.items():
            target_width = config['width']
            quality = config['quality']
            
            # Don't upscale
            if width <= target_width:
                resized_img = img.copy()
            else:
                new_height = int(height * (target_width / width))
                resized_img = img.resize((target_width, new_height), Image.Resampling.LANCZOS)
            
            # Convert to RGB for WEBP
            if resized_img.mode in ('RGBA', 'LA', 'P'):
                background = Image.new('RGB', resized_img.size, (14, 14, 14))
                if resized_img.mode == 'P':
                    resized_img = resized_img.convert('RGBA')
                if resized_img.mode == 'RGBA':
                    background.paste(resized_img, mask=resized_img.split()[-1])
                else:
                    background.paste(resized_img)
                resized_img = background
            elif resized_img.mode != 'RGB':
                resized_img = resized_img.convert('RGB')
            
            # Save variant
            filename = f"hero_{device}_{base_id}.webp"
            output = io.BytesIO()
            resized_img.save(output, format='WEBP', quality=quality, optimize=True)
            variant_contents = output.getvalue()
            
            file_path = upload_dir / filename
            with open(file_path, "wb") as f:
                f.write(variant_contents)
            
            variants[device] = {
                "url": f"/api/uploads/homepage/{filename}",
                "filename": filename,
                "width": resized_img.width,
                "height": resized_img.height,
                "size": len(variant_contents)
            }
        
        # Quality suggestions
        suggestions = []
        if quality_score < 50:
            suggestions.append("Consider using a higher resolution source image")
        if quality_score < 70:
            suggestions.append("Image may appear slightly soft on large screens")
        if width < 1920:
            suggestions.append("For best quality, use an image at least 1920px wide")
        
        return {
            "success": True,
            "variants": variants,
            "primaryUrl": variants['desktop']['url'],
            "original": {
                "width": width,
                "height": height,
                "size": original_size,
                "format": ext.replace('.', '').upper()
            },
            "aspectRatio": matched_ratio,
            "qualityScore": {
                "score": quality_score,
                "rating": "Excellent" if quality_score >= 80 else "Good" if quality_score >= 60 else "Fair" if quality_score >= 40 else "Low",
                "suggestions": suggestions
            },
            "devicePreview": {
                "desktop": {"safe": True, "warning": None},
                "tablet": {"safe": True, "warning": None},
                "mobile": {"safe": True, "warning": "Text may need adjustment for smaller screens"}
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Advanced hero upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Image processing failed: {str(e)}")


def calculate_image_quality_score(img: Image.Image) -> int:
    """
    Calculate a quality score (0-100) based on:
    - Resolution
    - Sharpness estimation
    - Contrast
    """
    try:
        width, height = img.size
        
        # Resolution score (0-40 points)
        # Full score at 1920x1080, scales down for smaller
        resolution_score = min(40, int((width * height) / (1920 * 1080) * 40))
        
        # Convert to grayscale for analysis
        gray = img.convert('L')
        
        # Sharpness estimation using variance of Laplacian approximation (0-30 points)
        # Higher variance = sharper image
        import numpy as np
        gray_array = np.array(gray, dtype=np.float64)
        
        # Simple edge detection variance
        laplacian_var = np.var(np.gradient(np.gradient(gray_array)))
        sharpness_score = min(30, int(laplacian_var / 100))
        
        # Contrast score (0-30 points)
        min_val = np.min(gray_array)
        max_val = np.max(gray_array)
        contrast = (max_val - min_val) / 255.0
        contrast_score = int(contrast * 30)
        
        total_score = resolution_score + sharpness_score + contrast_score
        return min(100, max(0, total_score))
        
    except Exception:
        # Fallback score based on resolution only
        width, height = img.size
        return min(100, int((width * height) / (1920 * 1080) * 70))

# ============= Homepage Template System (Pre-designed templates) =============
@api_router.get("/homepage-template")
async def get_homepage_template():
    """Get homepage template config for frontend (public)"""
    config = await db.homepage_template.find_one({"type": "main"}, {"_id": 0})
    return config

@api_router.get("/admin/homepage-template")
async def admin_get_homepage_template(admin: dict = Depends(get_admin_user)):
    """Get homepage template config for admin"""
    config = await db.homepage_template.find_one({"type": "main"}, {"_id": 0})
    return config

@api_router.put("/admin/homepage-template")
async def admin_update_homepage_template(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update homepage template config"""
    data["type"] = "main"
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.homepage_template.update_one(
        {"type": "main"}, 
        {"$set": data}, 
        upsert=True
    )
    
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_template_updated", f"Updated homepage template: {data.get('variant', 'unknown')}")
    return {"message": "Homepage template saved"}

# ============= Expense Management =============
@api_router.get("/admin/expense-categories")
async def get_expense_categories(admin: dict = Depends(get_admin_user)):
    """Get expense categories"""
    categories = await db.expense_categories.find({}, {"_id": 0}).to_list(100)
    if not categories:
        # Default categories
        defaults = [
            {"id": "exp_cat_1", "name": "Inventory/Stock Purchase", "description": "Product purchasing costs"},
            {"id": "exp_cat_2", "name": "Shipping & Logistics", "description": "Delivery partner costs"},
            {"id": "exp_cat_3", "name": "Marketing & Ads", "description": "Advertising spend"},
            {"id": "exp_cat_4", "name": "Platform Fees", "description": "Payment gateway, hosting fees"},
            {"id": "exp_cat_5", "name": "Salaries & Wages", "description": "Employee costs"},
            {"id": "exp_cat_6", "name": "Rent & Utilities", "description": "Office/warehouse costs"},
            {"id": "exp_cat_7", "name": "Returns & Refunds", "description": "Return processing costs"},
            {"id": "exp_cat_8", "name": "Miscellaneous", "description": "Other expenses"}
        ]
        # Insert without modifying original list
        for cat in defaults:
            await db.expense_categories.insert_one({**cat})
        return defaults
    return categories

@api_router.post("/admin/expense-categories")
async def create_expense_category(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create expense category"""
    category = {
        "id": f"exp_cat_{uuid.uuid4().hex[:8]}",
        "name": data.get("name", ""),
        "description": data.get("description", ""),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.expense_categories.insert_one({**category})
    await log_admin_activity(admin.get("email", "super_admin"), "expense_category_created", f"Created: {category['name']}")
    return category

@api_router.put("/admin/expense-categories/{cat_id}")
async def update_expense_category(cat_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update expense category"""
    await db.expense_categories.update_one({"id": cat_id}, {"$set": {"name": data.get("name"), "description": data.get("description")}})
    return {"message": "Category updated"}

@api_router.delete("/admin/expense-categories/{cat_id}")
async def delete_expense_category(cat_id: str, admin: dict = Depends(get_admin_user)):
    """Delete expense category"""
    await db.expense_categories.delete_one({"id": cat_id})
    await db.expenses.delete_many({"category_id": cat_id})
    return {"message": "Category deleted"}

@api_router.get("/admin/expenses")
async def get_expenses(admin: dict = Depends(get_admin_user), month: int = None, year: int = None):
    """Get expenses"""
    query = {}
    if month and year:
        query["month"] = month
        query["year"] = year
    expenses = await db.expenses.find(query, {"_id": 0}).sort([("year", -1), ("month", -1)]).to_list(500)
    return expenses

@api_router.post("/admin/expenses")
async def create_expense(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create expense entry"""
    expense = {
        "id": f"exp_{uuid.uuid4().hex[:8]}",
        "category_id": data.get("category_id"),
        "category_name": data.get("category_name", ""),
        "amount": float(data.get("amount", 0)),
        "month": data.get("month"),
        "year": data.get("year"),
        "notes": data.get("notes", ""),
        "expense_date": data.get("expense_date", ""),  # Actual expense/payment date
        "payment_mode": data.get("payment_mode", ""),  # UPI, Bank Transfer, Card, Cash, etc.
        "transaction_id": data.get("transaction_id", ""),  # UPI/Bank/Card reference ID
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.expenses.insert_one({**expense})
    await log_admin_activity(admin.get("email", "super_admin"), "expense_created", f"₹{expense['amount']} in {expense['category_name']}")
    return expense

@api_router.put("/admin/expenses/{exp_id}")
async def update_expense(exp_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update expense"""
    update_data = {
        "amount": float(data.get("amount", 0)),
        "notes": data.get("notes", "")
    }
    # Include optional fields if provided
    if "expense_date" in data:
        update_data["expense_date"] = data.get("expense_date", "")
    if "payment_mode" in data:
        update_data["payment_mode"] = data.get("payment_mode", "")
    if "transaction_id" in data:
        update_data["transaction_id"] = data.get("transaction_id", "")
    
    await db.expenses.update_one({"id": exp_id}, {"$set": update_data})
    return {"message": "Expense updated"}

@api_router.delete("/admin/expenses/{exp_id}")
async def delete_expense(exp_id: str, admin: dict = Depends(get_admin_user)):
    """Delete expense"""
    await db.expenses.delete_one({"id": exp_id})
    return {"message": "Expense deleted"}

@api_router.get("/admin/profit-loss")
async def get_profit_loss(admin: dict = Depends(get_admin_user), month: int = None, year: int = None):
    """Get profit/loss summary"""
    now = datetime.now(timezone.utc)
    target_month = month or now.month
    target_year = year or now.year
    
    # Get orders for the month
    start_date = f"{target_year}-{target_month:02d}-01"
    if target_month == 12:
        end_date = f"{target_year + 1}-01-01"
    else:
        end_date = f"{target_year}-{target_month + 1:02d}-01"
    
    orders = await db.orders.find({
        "created_at": {"$gte": start_date, "$lt": end_date},
        "status": {"$in": ["confirmed", "shipped", "delivered"]}
    }, {"_id": 0}).to_list(1000)
    
    gross_revenue = sum(o.get("total_amount", 0) for o in orders)
    total_orders = len(orders)
    
    # Calculate GST (assuming 18% included in price)
    # Total GST = (Amount * 18) / 118
    gst_collected = sum((o.get("total_amount", 0) * 18) / 118 for o in orders)
    
    # GST Split for Indian compliance
    # For intra-state: CGST 9% + SGST 9% = 18%
    # For inter-state: IGST 18%
    # Default to intra-state (CGST/SGST) as most D2C brands operate within state
    cgst = round(gst_collected / 2, 2)
    sgst = round(gst_collected / 2, 2)
    igst = 0  # Would be calculated based on shipping address state vs business state
    
    # Get expenses for the month
    expenses = await db.expenses.find({"month": target_month, "year": target_year}, {"_id": 0}).to_list(500)
    total_expenses = sum(e.get("amount", 0) for e in expenses)
    
    # Calculate by category
    expense_by_category = {}
    for e in expenses:
        cat = e.get("category_name", "Other")
        expense_by_category[cat] = expense_by_category.get(cat, 0) + e.get("amount", 0)
    
    net_revenue = gross_revenue - gst_collected
    net_profit = net_revenue - total_expenses
    
    # EBITDA Calculation
    # EBITDA = Net Revenue - Operating Expenses (excluding interest, taxes, depreciation, amortization)
    # For e-commerce: Operating Expenses = Total Expenses (all recorded expenses are operational)
    # Note: GST is already excluded from net_revenue, and we don't track interest/depreciation/amortization separately
    ebitda = net_revenue - total_expenses
    ebitda_percentage = (ebitda / net_revenue * 100) if net_revenue > 0 else 0
    
    # Calculate taxable value (value before GST)
    taxable_value = round(gross_revenue - gst_collected, 2)
    
    return {
        "month": target_month,
        "year": target_year,
        "gross_revenue": round(gross_revenue, 2),
        "gst_collected": round(gst_collected, 2),
        "cgst": cgst,
        "sgst": sgst,
        "igst": igst,
        "taxable_value": taxable_value,
        "net_revenue": round(net_revenue, 2),
        "total_expenses": round(total_expenses, 2),
        "expense_by_category": expense_by_category,
        "net_profit": round(net_profit, 2),
        "ebitda": round(ebitda, 2),
        "ebitda_percentage": round(ebitda_percentage, 2),
        "total_orders": total_orders,
        "is_profit": net_profit >= 0
    }

# ============= Logo & Favicon Settings (Separate) =============
@api_router.get("/admin/logo-settings")
async def get_logo_settings(admin: dict = Depends(get_admin_user)):
    """Get logo settings only"""
    settings = await db.settings.find_one({"type": "logo"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "logo",
            "logo_url": "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png",
            "header_desktop_width": 120,
            "header_tablet_width": 100,
            "header_mobile_width": 80,
            "footer_width": 100,
            "about_page_width": 180,
            "auth_page_width": 100,
            "show_in_header": True,
            "show_in_footer": True,
            "alt_text": "THE DHEET CLUB"
        }
    return settings

@api_router.put("/admin/logo-settings")
async def update_logo_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update logo settings only"""
    settings["type"] = "logo"
    await db.settings.update_one({"type": "logo"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "logo_updated", "Logo settings updated")
    return {"message": "Logo settings updated"}

@api_router.get("/admin/favicon-settings")
async def get_favicon_settings(admin: dict = Depends(get_admin_user)):
    """Get favicon settings only"""
    settings = await db.settings.find_one({"type": "favicon"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "favicon",
            "favicon_url": "https://customer-assets.emergentagent.com/job_ecommerce-cms-1/artifacts/jfuixmqc_The%20Dheet%20Club%20Icon.png",
            "size": 32,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
    return settings

@api_router.put("/admin/favicon-settings")
async def update_favicon_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update favicon settings only"""
    settings["type"] = "favicon"
    settings["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.settings.update_one({"type": "favicon"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "favicon_updated", "Favicon updated")
    return {"message": "Favicon settings updated", "cache_bust": settings["updated_at"]}

@api_router.post("/admin/favicon-upload")
async def upload_favicon(file: UploadFile = File(...), admin: dict = Depends(get_admin_user)):
    """Upload favicon image"""
    # Validate file type
    allowed_types = ['image/png', 'image/jpeg', 'image/jpg', 'image/x-icon', 'image/svg+xml', 'image/vnd.microsoft.icon']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: PNG, JPG, ICO, SVG")
    
    # Read file content
    content = await file.read()
    
    # Validate file size (max 512KB)
    if len(content) > 512 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 512KB")
    
    # Generate unique filename
    ext = file.filename.split('.')[-1] if '.' in file.filename else 'png'
    filename = f"favicon_{uuid.uuid4().hex[:8]}.{ext}"
    
    # For now, we'll encode as base64 data URL (in production, upload to cloud storage)
    import base64
    data_url = f"data:{file.content_type};base64,{base64.b64encode(content).decode()}"
    
    # Save to settings
    settings = {
        "type": "favicon",
        "favicon_url": data_url,
        "original_filename": file.filename,
        "size": 32,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.settings.update_one({"type": "favicon"}, {"$set": settings}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "favicon_uploaded", f"Favicon uploaded: {file.filename}")
    
    return {"message": "Favicon uploaded", "favicon_url": data_url, "cache_bust": settings["updated_at"]}

# Public endpoints
@api_router.get("/logo")
async def get_logo():
    """Get logo for frontend"""
    settings = await db.settings.find_one({"type": "logo"}, {"_id": 0, "type": 0})
    if not settings:
        return {
            "logo_url": "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png",
            "header_desktop_width": 120,
            "header_tablet_width": 100,
            "header_mobile_width": 80,
            "footer_width": 100,
            "about_page_width": 180,
            "auth_page_width": 100,
            "show_in_header": True,
            "show_in_footer": True,
            "alt_text": "THE DHEET CLUB"
        }
    return settings

@api_router.get("/favicon")
async def get_favicon():
    """Get favicon for frontend"""
    settings = await db.settings.find_one({"type": "favicon"}, {"_id": 0, "type": 0})
    if not settings:
        return {
            "favicon_url": "https://customer-assets.emergentagent.com/job_ecommerce-cms-1/artifacts/jfuixmqc_The%20Dheet%20Club%20Icon.png",
            "size": 32,
            "updated_at": None
        }
    return settings

# ============= Admin Store Settings =============
@api_router.get("/admin/settings")
async def get_store_settings(admin: dict = Depends(get_admin_user)):
    settings = await db.settings.find_one({"type": "store"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "store", 
            "store_name": "THE DHEET CLUB", 
            "cod_enabled": True, 
            "cod_fee": 150, 
            "store_paused": False, 
            "min_order_amount": 0,
            "low_stock_threshold": 5,
            "enable_reviews": True,
            "enable_wishlist": True
        }
        await db.settings.insert_one(settings)
    return settings

@api_router.put("/admin/settings")
async def update_store_settings(settings: StoreSettings, admin: dict = Depends(get_admin_user)):
    await db.settings.update_one({"type": "store"}, {"$set": settings.dict()}, upsert=True)
    return {"message": "Settings updated"}

# ============= Payment Settings (Razorpay) =============
@api_router.get("/admin/payment-settings")
async def get_payment_settings(admin: dict = Depends(get_admin_user)):
    """Get payment gateway settings"""
    settings = await db.settings.find_one({"type": "payment"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "payment",
            "razorpay_enabled": True,
            "razorpay_mode": "test",  # test or live
            "razorpay_test_key_id": os.environ.get('RAZORPAY_KEY_ID', ''),
            "razorpay_test_key_secret": "***HIDDEN***",  # Don't expose secret
            "razorpay_live_key_id": "",
            "razorpay_live_key_secret": "***HIDDEN***",
            "cod_enabled": True,
            "cod_advance_amount": 150,
            "min_order_for_cod": 0,
            "max_order_for_cod": 50000
        }
        await db.settings.insert_one(dict(settings))
        settings = await db.settings.find_one({"type": "payment"}, {"_id": 0})
    # Hide secrets for display
    if settings.get("razorpay_test_key_secret"):
        settings["razorpay_test_key_secret"] = "***HIDDEN***"
    if settings.get("razorpay_live_key_secret"):
        settings["razorpay_live_key_secret"] = "***HIDDEN***"
    return settings

@api_router.put("/admin/payment-settings")
async def update_payment_settings(settings: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update payment gateway settings"""
    # Fetch existing to preserve secrets if not updated
    existing = await db.settings.find_one({"type": "payment"}, {"_id": 0})
    if existing:
        # Preserve secrets if placeholder sent
        if settings.get("razorpay_test_key_secret") == "***HIDDEN***":
            settings["razorpay_test_key_secret"] = existing.get("razorpay_test_key_secret", "")
        if settings.get("razorpay_live_key_secret") == "***HIDDEN***":
            settings["razorpay_live_key_secret"] = existing.get("razorpay_live_key_secret", "")
    
    settings["type"] = "payment"
    await db.settings.update_one({"type": "payment"}, {"$set": settings}, upsert=True)
    
    # Update the Razorpay client if keys changed
    global razorpay_client
    mode = settings.get("razorpay_mode", "test")
    if mode == "live":
        key_id = settings.get("razorpay_live_key_id", "")
        key_secret = settings.get("razorpay_live_key_secret", "")
    else:
        key_id = settings.get("razorpay_test_key_id", os.environ.get('RAZORPAY_KEY_ID', ''))
        key_secret = settings.get("razorpay_test_key_secret", os.environ.get('RAZORPAY_KEY_SECRET', ''))
    
    if key_id and key_secret:
        razorpay_client = razorpay.Client(auth=(key_id, key_secret))
    
    return {"message": "Payment settings updated"}

@api_router.get("/admin/payment-settings/verify")
async def verify_razorpay_connection(admin: dict = Depends(get_admin_user)):
    """Verify Razorpay connection is working"""
    try:
        # Try to fetch orders to verify connection
        razorpay_client.order.all({"count": 1})
        return {"status": "connected", "message": "Razorpay connection verified"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# ============= Customer Order Tracking =============
@api_router.get("/track/{order_id}")
async def track_order(order_id: str):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0, "user_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Calculate expected delivery date (5-7 days from order)
    expected_delivery = None
    if order.get('created_at'):
        try:
            created = datetime.fromisoformat(order['created_at'].replace('Z', '+00:00'))
            expected = created + timedelta(days=7)
            expected_delivery = expected.isoformat()
        except:
            pass
    
    tracking_info = {
        "order_id": order['id'],
        "status": order.get('status', 'pending'),
        "tracking_number": order.get('tracking_number'),
        "courier": order.get('courier'),
        "items": order.get('items', []),
        "created_at": order.get('created_at'),
        "updated_at": order.get('updated_at'),
        "expected_delivery": order.get('expected_delivery') or expected_delivery,
        "address": {
            "city": order.get('address', {}).get('city'),
            "state": order.get('address', {}).get('state'),
            "pincode": order.get('address', {}).get('pincode')
        }
    }
    
    if order.get('courier') and order.get('tracking_number'):
        partners = await db.delivery_partners.find({"code": order['courier']}, {"_id": 0}).to_list(1)
        if partners:
            tracking_info["tracking_url"] = partners[0].get('tracking_url', '') + order['tracking_number']
    
    return tracking_info

# ============= Cart Endpoints =============
@api_router.get("/cart")
async def get_cart(current_user: dict = Depends(get_current_user)):
    cart_items = await db.cart.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    for item in cart_items:
        db_product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
        product = db_product or next((p for p in PRODUCTS_DATA if p['id'] == item['product_id']), None)
        if product:
            item['product'] = product
    return cart_items

@api_router.post("/cart")
async def add_to_cart(item: CartItem, current_user: dict = Depends(get_current_user)):
    db_product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
    product = db_product or next((p for p in PRODUCTS_DATA if p['id'] == item.product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    existing_item = await db.cart.find_one({"user_id": current_user['id'], "product_id": item.product_id, "size": item.size}, {"_id": 0})
    
    if existing_item:
        await db.cart.update_one({"user_id": current_user['id'], "product_id": item.product_id, "size": item.size}, {"$set": {"quantity": item.quantity}})
    else:
        cart_doc = {"id": str(uuid.uuid4()), "user_id": current_user['id'], "product_id": item.product_id, "size": item.size, "quantity": item.quantity, "added_at": datetime.now(timezone.utc).isoformat()}
        await db.cart.insert_one(cart_doc)
    return {"message": "Item added to cart"}

@api_router.delete("/cart/{item_id}")
async def remove_from_cart(item_id: str, current_user: dict = Depends(get_current_user)):
    await db.cart.delete_one({"id": item_id, "user_id": current_user['id']})
    return {"message": "Item removed from cart"}

@api_router.delete("/cart")
async def clear_cart(current_user: dict = Depends(get_current_user)):
    await db.cart.delete_many({"user_id": current_user['id']})
    return {"message": "Cart cleared"}

# ============= Wishlist Endpoints =============
@api_router.get("/wishlist")
async def get_wishlist(current_user: dict = Depends(get_current_user)):
    wishlist_items = await db.wishlist.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    for item in wishlist_items:
        db_product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
        product = db_product or next((p for p in PRODUCTS_DATA if p['id'] == item['product_id']), None)
        if product:
            item['product'] = product
    return wishlist_items

@api_router.post("/wishlist")
async def add_to_wishlist(item: WishlistItem, current_user: dict = Depends(get_current_user)):
    existing = await db.wishlist.find_one({"user_id": current_user['id'], "product_id": item.product_id})
    if existing:
        return {"message": "Already in wishlist"}
    
    wishlist_doc = {"id": str(uuid.uuid4()), "user_id": current_user['id'], "product_id": item.product_id, "added_at": datetime.now(timezone.utc).isoformat()}
    await db.wishlist.insert_one(wishlist_doc)
    return {"message": "Added to wishlist"}

@api_router.delete("/wishlist/{product_id}")
async def remove_from_wishlist(product_id: str, current_user: dict = Depends(get_current_user)):
    await db.wishlist.delete_one({"user_id": current_user['id'], "product_id": product_id})
    return {"message": "Removed from wishlist"}

# ============= Address Endpoints =============
@api_router.get("/addresses")
async def get_addresses(current_user: dict = Depends(get_current_user)):
    addresses = await db.addresses.find({"user_id": current_user['id']}, {"_id": 0}).to_list(10)
    return addresses

@api_router.post("/addresses")
async def add_address(address: Address, current_user: dict = Depends(get_current_user)):
    if address.is_default:
        await db.addresses.update_many({"user_id": current_user['id']}, {"$set": {"is_default": False}})
    
    address_doc = {"id": str(uuid.uuid4()), "user_id": current_user['id'], **address.dict()}
    await db.addresses.insert_one(address_doc)
    return {"message": "Address added", "address": {k: v for k, v in address_doc.items() if k != '_id'}}

# ============= Coupon Endpoints =============
class CouponValidateRequest(BaseModel):
    code: Optional[str] = None
    coupon_code: Optional[str] = None
    cart_total: int
    user_id: Optional[str] = None

@api_router.post("/coupons/validate")
@api_router.post("/apply-coupon")
async def validate_coupon(coupon_data: CouponApply, authorization: str = Header(None)):
    coupon_code = coupon_data.coupon_code or coupon_data.code
    if not coupon_code:
        raise HTTPException(status_code=400, detail="Coupon code is required")
    
    coupon = await db.coupons.find_one({"code": coupon_code.upper()}, {"_id": 0})
    if not coupon:
        raise HTTPException(status_code=400, detail="Invalid coupon code")
    
    # Check if coupon is active
    if not coupon.get('is_active', True):
        raise HTTPException(status_code=400, detail="This coupon is no longer active")
    
    now = datetime.now(timezone.utc)
    
    # Check start date
    valid_from = coupon.get('valid_from')
    if valid_from:
        try:
            start = datetime.fromisoformat(valid_from.replace('Z', '+00:00'))
            if now < start:
                start_str = start.strftime('%d %b %Y')
                raise HTTPException(status_code=400, detail=f"This coupon is not yet active. Valid from {start_str}")
        except HTTPException:
            raise
        except:
            pass
    
    # Check expiry date
    valid_until = coupon.get('valid_until')
    if valid_until:
        try:
            end = datetime.fromisoformat(valid_until.replace('Z', '+00:00'))
            if now > end:
                raise HTTPException(status_code=400, detail="This coupon has expired")
        except HTTPException:
            raise
        except:
            pass
    
    # Check total usage limit
    max_uses = coupon.get('max_uses')
    if max_uses and coupon.get('used_count', 0) >= max_uses:
        raise HTTPException(status_code=400, detail="This coupon has reached its usage limit")
    
    # Check minimum cart value
    min_cart = coupon.get('min_cart_value', 0)
    if coupon_data.cart_total < min_cart:
        raise HTTPException(status_code=400, detail=f"Minimum order of ₹{min_cart} required for this coupon")
    
    # Get user ID from token if available
    user_id = None
    if authorization:
        try:
            token = authorization.replace("Bearer ", "")
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user_id = payload.get('user_id')
        except:
            pass
    
    # Check per-user limit
    if user_id and coupon.get('max_uses_per_user'):
        user_usage = await db.orders.count_documents({
            "user_id": user_id, 
            "coupon_code": coupon_code.upper()
        })
        if user_usage >= coupon['max_uses_per_user']:
            raise HTTPException(status_code=400, detail=f"You've already used this coupon {user_usage} time(s)")
    
    # Check first order only
    if coupon.get('first_order_only') and user_id:
        previous_orders = await db.orders.count_documents({"user_id": user_id})
        if previous_orders > 0:
            raise HTTPException(status_code=400, detail="This coupon is only valid for first-time customers")
    
    # Calculate discount
    if coupon['discount_type'] == 'percentage':
        discount = int(coupon_data.cart_total * coupon['discount_value'] / 100)
        # Apply max discount cap if set
        max_cap = coupon.get('max_discount_cap')
        if max_cap and discount > max_cap:
            discount = max_cap
    else:
        discount = coupon['discount_value']
    
    # Ensure discount doesn't exceed cart total
    if discount > coupon_data.cart_total:
        discount = coupon_data.cart_total
    
    return {
        "valid": True, 
        "discount_amount": discount, 
        "coupon_code": coupon_code.upper(), 
        "final_amount": coupon_data.cart_total - discount,
        "discount_type": coupon['discount_type'],
        "discount_value": coupon['discount_value'],
        "max_discount_cap": coupon.get('max_discount_cap'),
        "description": coupon.get('description', '')
    }

@api_router.post("/coupons/increment-usage")
async def increment_coupon_usage(code: str):
    """Increment coupon usage count after successful order"""
    await db.coupons.update_one(
        {"code": code.upper()},
        {"$inc": {"used_count": 1}}
    )
    return {"message": "Usage incremented"}

# ============= Order Endpoints =============
@api_router.post("/orders/create-razorpay-order")
async def create_razorpay_order(order_data: OrderCreate, current_user: dict = Depends(get_current_user)):
    global PRODUCTS_DATA
    
    # Determine payment amount
    COD_FEE = 150
    payment_amount = COD_FEE if order_data.payment_method == "cod" else (order_data.total_amount - order_data.discount_amount)
    
    try:
        razorpay_order = razorpay_client.order.create({
            "amount": payment_amount * 100,
            "currency": "INR",
            "payment_capture": 1
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Payment gateway error: {str(e)}")
    
    order_id = f"ORD_{str(uuid.uuid4())[:8].upper()}"
    order_doc = {
        "id": order_id,
        "user_id": current_user['id'],
        "items": order_data.items,
        "address": order_data.address,
        "total_amount": order_data.total_amount - order_data.discount_amount,
        "discount_amount": order_data.discount_amount,
        "coupon_code": order_data.coupon_code,
        "payment_method": order_data.payment_method,
        "payment_amount": payment_amount,
        "cod_balance": (order_data.total_amount - order_data.discount_amount - COD_FEE) if order_data.payment_method == "cod" else 0,
        "razorpay_order_id": razorpay_order['id'],
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    
    return {"order_id": order_id, "razorpay_order_id": razorpay_order['id'], "amount": payment_amount, "key_id": RAZORPAY_KEY_ID}

@api_router.post("/orders/verify-payment")
async def verify_payment(payment_data: Dict[str, str], current_user: dict = Depends(get_current_user)):
    global PRODUCTS_DATA
    
    order = await db.orders.find_one({"id": payment_data['order_id']}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Verify signature
    try:
        razorpay_client.utility.verify_payment_signature({
            'razorpay_order_id': payment_data['razorpay_order_id'],
            'razorpay_payment_id': payment_data['razorpay_payment_id'],
            'razorpay_signature': payment_data['razorpay_signature']
        })
    except Exception:
        raise HTTPException(status_code=400, detail="Payment verification failed")
    
    # Update order
    await db.orders.update_one(
        {"id": payment_data['order_id']},
        {"$set": {"status": "confirmed", "payment_status": "paid", "razorpay_payment_id": payment_data['razorpay_payment_id'], "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Reduce stock
    for item in order['items']:
        product_id = item['product_id']
        size = item['size']
        quantity = item['quantity']
        
        await db.products.update_one({"id": product_id}, {"$inc": {f"stock.{size}": -quantity}})
        
        for idx, p in enumerate(PRODUCTS_DATA):
            if p['id'] == product_id:
                PRODUCTS_DATA[idx]['stock'][size] = max(0, PRODUCTS_DATA[idx]['stock'].get(size, 0) - quantity)
                # Auto-update status
                if sum(PRODUCTS_DATA[idx]['stock'].values()) == 0:
                    PRODUCTS_DATA[idx]['status'] = 'out_of_stock'
                break
    
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    # Clear cart
    await db.cart.delete_many({"user_id": current_user['id']})
    
    # Mark cart as converted (for abandoned cart tracking)
    await db.cart_tracking.update_one(
        {"user_id": current_user['id']},
        {"$set": {"converted": True, "converted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Increment coupon usage if coupon was used
    if order.get('coupon_code'):
        await db.coupons.update_one(
            {"code": order['coupon_code']},
            {"$inc": {"used_count": 1}}
        )
    
    # Send order confirmation email
    email_settings = await db.settings.find_one({"type": "email_notifications"}, {"_id": 0})
    if not email_settings or email_settings.get('order_confirmation', True):
        updated_order = await db.orders.find_one({"id": payment_data['order_id']}, {"_id": 0})
        await send_order_confirmation(updated_order, current_user['email'])
    
    return {"message": "Payment verified", "order_id": payment_data['order_id']}

@api_router.get("/orders")
async def get_user_orders(current_user: dict = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": current_user['id']}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user['id']}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# ============= Contact =============
@api_router.post("/contact")
async def submit_contact(message: ContactMessage):
    contact_doc = {"id": str(uuid.uuid4()), **message.dict(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.contacts.insert_one(contact_doc)
    return {"message": "Message sent successfully"}

# ============= Email Notification Service =============
from email_templates import (
    order_confirmation_email, order_shipped_email, order_delivered_email,
    abandoned_cart_email, order_status_update_email, base_template
)

async def get_logo_url_from_db():
    """Get logo URL from database settings"""
    settings = await db.settings.find_one({"type": "logo"}, {"_id": 0})
    if settings and settings.get("logo_url"):
        return settings["logo_url"]
    return "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png"

async def send_email(to_email: str, subject: str, html_content: str):
    """Send email using Resend API"""
    if not resend.api_key or resend.api_key == 'your_resend_api_key_here':
        logging.warning(f"Resend API key not configured. Email not sent to {to_email}")
        return False
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [to_email],
            "subject": subject,
            "html": html_content
        }
        resend.Emails.send(params)
        logging.info(f"Email sent to {to_email}: {subject}")
        return True
    except Exception as e:
        logging.error(f"Failed to send email to {to_email}: {str(e)}")
        return False

async def send_order_confirmation(order: dict, user_email: str):
    """Send order confirmation email"""
    logo_url = await get_logo_url_from_db()
    items = []
    for item in order.get('items', []):
        product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
        items.append({
            "name": product['name'] if product else item.get('name', 'Product'),
            "image": product['images'][0] if product and product.get('images') else '',
            "size": item.get('size', '-'),
            "quantity": item.get('quantity', 1),
            "price": item.get('price', 0)
        })
    subject, html = order_confirmation_email(order, items, logo_url)
    await send_email(user_email, subject, html)

async def send_order_status_email(order: dict, new_status: str, tracking_number: str = None, courier: str = None):
    """Send order status update email"""
    logo_url = await get_logo_url_from_db()
    user = await db.users.find_one({"id": order['user_id']}, {"_id": 0, "email": 1})
    if not user:
        return
    
    if new_status == 'shipped' and tracking_number:
        subject, html = order_shipped_email(order, tracking_number, courier, logo_url)
    elif new_status == 'delivered':
        subject, html = order_delivered_email(order, logo_url)
    else:
        subject, html = order_status_update_email(order, new_status, None, logo_url)
    
    await send_email(user['email'], subject, html)

# ============= Abandoned Cart Recovery System =============
class AbandonedCartSettings(BaseModel):
    enabled: bool = True
    first_email_delay_hours: int = 1
    second_email_delay_hours: int = 24
    first_email_coupon_id: Optional[str] = None
    second_email_coupon_id: Optional[str] = None
    email_subject_1hr: str = "You left something behind..."
    email_subject_24hr: str = "Still thinking about it? Your cart misses you"

@api_router.get("/admin/abandoned-cart/settings")
async def get_abandoned_cart_settings(admin: dict = Depends(get_admin_user)):
    """Get abandoned cart recovery settings"""
    settings = await db.settings.find_one({"type": "abandoned_cart"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "abandoned_cart",
            "enabled": True,
            "first_email_delay_hours": 1,
            "second_email_delay_hours": 24,
            "first_email_coupon_id": None,
            "second_email_coupon_id": None,
            "email_subject_1hr": "You left something behind...",
            "email_subject_24hr": "Still thinking about it? Your cart misses you"
        }
        await db.settings.insert_one(dict(settings))
        settings = await db.settings.find_one({"type": "abandoned_cart"}, {"_id": 0})
    return settings

@api_router.put("/admin/abandoned-cart/settings")
async def update_abandoned_cart_settings(settings: AbandonedCartSettings, admin: dict = Depends(get_admin_user)):
    """Update abandoned cart recovery settings"""
    await db.settings.update_one(
        {"type": "abandoned_cart"},
        {"$set": settings.dict()},
        upsert=True
    )
    return {"message": "Settings updated"}

@api_router.get("/admin/abandoned-carts")
async def get_abandoned_carts(admin: dict = Depends(get_admin_user)):
    """Get list of abandoned carts"""
    # Get carts that haven't been updated in 1+ hours and have items
    cutoff_time = datetime.now(timezone.utc) - timedelta(hours=1)
    
    abandoned = await db.cart_tracking.find({
        "last_activity": {"$lt": cutoff_time.isoformat()},
        "items_count": {"$gt": 0},
        "converted": False
    }, {"_id": 0}).sort("last_activity", -1).to_list(100)
    
    # Enrich with user info
    for cart in abandoned:
        user = await db.users.find_one({"id": cart.get('user_id')}, {"_id": 0, "name": 1, "email": 1})
        cart['user'] = user
    
    return abandoned

@api_router.post("/admin/abandoned-cart/{cart_id}/send-recovery")
async def send_recovery_email_manual(cart_id: str, admin: dict = Depends(get_admin_user)):
    """Manually trigger recovery email for a specific cart"""
    cart = await db.cart_tracking.find_one({"id": cart_id}, {"_id": 0})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    user = await db.users.find_one({"id": cart['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get cart items with product details
    cart_items = []
    for item in cart.get('items', []):
        product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
        if product:
            cart_items.append({
                "name": product['name'],
                "image": product['images'][0] if product.get('images') else '',
                "size": item.get('size', '-'),
                "quantity": item.get('quantity', 1),
                "price": product['price']
            })
    
    # Get recovery settings and coupon
    settings = await db.settings.find_one({"type": "abandoned_cart"}, {"_id": 0})
    coupon = None
    if settings and settings.get('second_email_coupon_id'):
        coupon = await db.coupons.find_one({"id": settings['second_email_coupon_id']}, {"_id": 0})
    
    logo_url = await get_logo_url_from_db()
    subject, html = abandoned_cart_email(user, cart_items, {"is_24hr_email": True, "coupon": coupon}, logo_url)
    success = await send_email(user['email'], subject, html)
    
    if success:
        await db.cart_tracking.update_one(
            {"id": cart_id},
            {"$set": {"recovery_email_sent": datetime.now(timezone.utc).isoformat()}}
        )
        return {"message": "Recovery email sent"}
    else:
        raise HTTPException(status_code=500, detail="Failed to send email")

# Track cart activity for abandonment detection
@api_router.post("/cart/track-activity")
async def track_cart_activity(authorization: str = Header(None)):
    """Track cart activity for abandonment detection"""
    if not authorization:
        return {"status": "ok"}
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            return {"status": "ok"}
        
        # Get user's cart
        cart_items = await db.cart.find({"user_id": user_id}, {"_id": 0}).to_list(100)
        
        # Update or create cart tracking record
        await db.cart_tracking.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "user_id": user_id,
                    "last_activity": datetime.now(timezone.utc).isoformat(),
                    "items_count": len(cart_items),
                    "items": [{"product_id": i['product_id'], "size": i['size'], "quantity": i['quantity']} for i in cart_items],
                    "converted": False
                },
                "$setOnInsert": {"id": str(uuid.uuid4()), "created_at": datetime.now(timezone.utc).isoformat()}
            },
            upsert=True
        )
        return {"status": "ok"}
    except Exception as e:
        logging.error(f"Cart tracking error: {str(e)}")
        return {"status": "ok"}

# Background task to process abandoned carts
async def process_abandoned_carts():
    """Background task to send abandoned cart emails"""
    settings = await db.settings.find_one({"type": "abandoned_cart"}, {"_id": 0})
    if not settings or not settings.get('enabled', True):
        return
    
    now = datetime.now(timezone.utc)
    first_delay = timedelta(hours=settings.get('first_email_delay_hours', 1))
    second_delay = timedelta(hours=settings.get('second_email_delay_hours', 24))
    
    # Find carts for first email (1 hour abandoned, no email sent)
    first_cutoff = (now - first_delay).isoformat()
    first_email_carts = await db.cart_tracking.find({
        "last_activity": {"$lt": first_cutoff},
        "items_count": {"$gt": 0},
        "converted": False,
        "first_email_sent": {"$exists": False}
    }, {"_id": 0}).to_list(50)
    
    for cart in first_email_carts:
        user = await db.users.find_one({"id": cart['user_id']}, {"_id": 0})
        if not user:
            continue
        
        cart_items = []
        for item in cart.get('items', []):
            product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
            if product:
                cart_items.append({
                    "name": product['name'],
                    "image": product['images'][0] if product.get('images') else '',
                    "size": item.get('size', '-'),
                    "quantity": item.get('quantity', 1),
                    "price": product['price']
                })
        
        if cart_items:
            coupon = None
            if settings.get('first_email_coupon_id'):
                coupon = await db.coupons.find_one({"id": settings['first_email_coupon_id']}, {"_id": 0})
            
            subject, html = abandoned_cart_email(user, cart_items, {"is_24hr_email": False, "coupon": coupon})
            if await send_email(user['email'], subject, html):
                await db.cart_tracking.update_one(
                    {"id": cart['id']},
                    {"$set": {"first_email_sent": now.isoformat()}}
                )
    
    # Find carts for second email (24 hours abandoned, first email sent, no second)
    second_cutoff = (now - second_delay).isoformat()
    second_email_carts = await db.cart_tracking.find({
        "last_activity": {"$lt": second_cutoff},
        "items_count": {"$gt": 0},
        "converted": False,
        "first_email_sent": {"$exists": True},
        "second_email_sent": {"$exists": False}
    }, {"_id": 0}).to_list(50)
    
    for cart in second_email_carts:
        user = await db.users.find_one({"id": cart['user_id']}, {"_id": 0})
        if not user:
            continue
        
        cart_items = []
        for item in cart.get('items', []):
            product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
            if product:
                cart_items.append({
                    "name": product['name'],
                    "image": product['images'][0] if product.get('images') else '',
                    "size": item.get('size', '-'),
                    "quantity": item.get('quantity', 1),
                    "price": product['price']
                })
        
        if cart_items:
            coupon = None
            if settings.get('second_email_coupon_id'):
                coupon = await db.coupons.find_one({"id": settings['second_email_coupon_id']}, {"_id": 0})
            
            subject, html = abandoned_cart_email(user, cart_items, {"is_24hr_email": True, "coupon": coupon})
            if await send_email(user['email'], subject, html):
                await db.cart_tracking.update_one(
                    {"id": cart['id']},
                    {"$set": {"second_email_sent": now.isoformat()}}
                )

# ============= Email Notification Settings (Admin) =============
class EmailNotificationSettings(BaseModel):
    order_confirmation: bool = True
    order_shipped: bool = True
    order_delivered: bool = True
    order_cancelled: bool = True
    return_approved: bool = True
    return_rejected: bool = True

@api_router.get("/admin/email-settings")
async def get_email_settings(admin: dict = Depends(get_admin_user)):
    """Get email notification settings"""
    settings = await db.settings.find_one({"type": "email_notifications"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "email_notifications",
            "order_confirmation": True,
            "order_shipped": True,
            "order_delivered": True,
            "order_cancelled": True,
            "return_approved": True,
            "return_rejected": True
        }
        await db.settings.insert_one(dict(settings))
        settings = await db.settings.find_one({"type": "email_notifications"}, {"_id": 0})
    return settings

@api_router.put("/admin/email-settings")
async def update_email_settings(settings: EmailNotificationSettings, admin: dict = Depends(get_admin_user)):
    """Update email notification settings"""
    await db.settings.update_one(
        {"type": "email_notifications"},
        {"$set": settings.dict()},
        upsert=True
    )
    return {"message": "Email settings updated"}

# ============= Delivery Partner System (Enhanced) =============
class DeliveryStatusUpdate(BaseModel):
    status: str
    location: Optional[str] = None
    description: Optional[str] = None
    timestamp: Optional[str] = None

@api_router.get("/admin/tracking-statuses")
async def get_tracking_statuses(admin: dict = Depends(get_admin_user)):
    """Get customizable tracking status stages"""
    statuses = await db.settings.find_one({"type": "tracking_statuses"}, {"_id": 0})
    if not statuses:
        statuses = {
            "type": "tracking_statuses",
            "stages": [
                {"id": "order_placed", "label": "Order Placed", "description": "Your order has been placed", "order": 1},
                {"id": "confirmed", "label": "Order Confirmed", "description": "Your order is confirmed", "order": 2},
                {"id": "processing", "label": "Processing", "description": "Your order is being prepared", "order": 3},
                {"id": "shipped", "label": "Shipped", "description": "Your order has been shipped", "order": 4},
                {"id": "in_transit", "label": "In Transit", "description": "Your order is on the way", "order": 5},
                {"id": "out_for_delivery", "label": "Out for Delivery", "description": "Your order is out for delivery", "order": 6},
                {"id": "delivered", "label": "Delivered", "description": "Your order has been delivered", "order": 7}
            ]
        }
        await db.settings.insert_one(statuses)
    return statuses

@api_router.put("/admin/tracking-statuses")
async def update_tracking_statuses(stages: List[Dict], admin: dict = Depends(get_admin_user)):
    """Update customizable tracking status stages"""
    await db.settings.update_one(
        {"type": "tracking_statuses"},
        {"$set": {"stages": stages}},
        upsert=True
    )
    return {"message": "Tracking statuses updated"}

@api_router.post("/admin/orders/{order_id}/tracking-update")
async def add_tracking_update(order_id: str, update: DeliveryStatusUpdate, admin: dict = Depends(get_admin_user)):
    """Add a tracking update to an order"""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    tracking_update = {
        "id": str(uuid.uuid4()),
        "status": update.status,
        "location": update.location,
        "description": update.description,
        "timestamp": update.timestamp or datetime.now(timezone.utc).isoformat(),
        "added_by": "admin"
    }
    
    # Add to tracking history
    await db.orders.update_one(
        {"id": order_id},
        {
            "$push": {"tracking_history": tracking_update},
            "$set": {"last_tracking_update": tracking_update['timestamp']}
        }
    )
    
    # Send email notification if status is significant
    email_settings = await db.settings.find_one({"type": "email_notifications"}, {"_id": 0})
    if email_settings:
        if update.status == 'shipped' and email_settings.get('order_shipped', True):
            await send_order_status_email(order, 'shipped', order.get('tracking_number'), order.get('courier'))
        elif update.status == 'delivered' and email_settings.get('order_delivered', True):
            await send_order_status_email(order, 'delivered')
    
    return {"message": "Tracking update added", "update": tracking_update}

@api_router.get("/admin/orders/{order_id}/tracking-history")
async def get_tracking_history(order_id: str, admin: dict = Depends(get_admin_user)):
    """Get full tracking history for an order"""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0, "tracking_history": 1, "tracking_number": 1, "courier": 1})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# ============= Global SEO Settings =============

@api_router.get("/seo-settings")
async def get_public_seo_settings():
    """Public endpoint to get global SEO settings for frontend"""
    settings = await db.settings.find_one({"type": "global_seo"}, {"_id": 0})
    if not settings:
        # Return defaults
        brand = await db.settings.find_one({"type": "brand"}, {"_id": 0})
        brand_name = brand.get("brand_name", "THE DHEET CLUB") if brand else "THE DHEET CLUB"
        return {
            "site_name": brand_name,
            "default_title": f"{brand_name} - Premium Men's Streetwear",
            "default_description": "Premium streetwear for men. Oversized t-shirts, regular fit essentials, and statement typography tees. Silent by design. Dheet by nature.",
            "default_image": "",
            "social_links": {
                "instagram": "",
                "facebook": "",
                "twitter": "",
                "youtube": ""
            },
            "organization_description": f"Premium men's streetwear brand focused on oversized t-shirts and statement pieces.",
            "keywords": "streetwear, t-shirts, oversized, men's fashion, premium clothing"
        }
    return settings

@api_router.get("/admin/seo-settings")
async def get_admin_seo_settings(admin: dict = Depends(get_admin_user)):
    """Admin endpoint to get global SEO settings"""
    settings = await db.settings.find_one({"type": "global_seo"}, {"_id": 0})
    brand = await db.settings.find_one({"type": "brand"}, {"_id": 0})
    brand_name = brand.get("brand_name", "THE DHEET CLUB") if brand else "THE DHEET CLUB"
    
    if not settings:
        # Create defaults
        defaults = {
            "type": "global_seo",
            "site_name": brand_name,
            "default_title": f"{brand_name} - Premium Men's Streetwear",
            "default_description": "Premium streetwear for men. Oversized t-shirts, regular fit essentials, and statement typography tees. Silent by design. Dheet by nature.",
            "default_image": "",
            "social_links": {
                "instagram": "",
                "facebook": "",
                "twitter": "",
                "youtube": ""
            },
            "organization_description": f"Premium men's streetwear brand focused on oversized t-shirts and statement pieces.",
            "keywords": "streetwear, t-shirts, oversized, men's fashion, premium clothing",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.settings.insert_one(defaults)
        settings = await db.settings.find_one({"type": "global_seo"}, {"_id": 0})
    return settings

@api_router.put("/admin/seo-settings")
async def update_seo_settings(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update global SEO settings"""
    data["type"] = "global_seo"
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"type": "global_seo"},
        {"$set": data},
        upsert=True
    )
    await log_admin_activity(admin.get("email", "admin"), "seo_settings_updated", "Updated global SEO settings")
    return {"message": "SEO settings updated"}

# ============= SEO & Sitemap =============
from fastapi.responses import Response

@api_router.get("/sitemap.xml")
async def generate_sitemap():
    """Generate dynamic sitemap.xml"""
    base_url = os.environ.get('FRONTEND_URL', 'https://finview-admin.preview.emergentagent.com')
    
    # Static pages
    static_pages = [
        {"loc": "/", "priority": "1.0", "changefreq": "daily"},
        {"loc": "/shop", "priority": "0.9", "changefreq": "daily"},
        {"loc": "/about", "priority": "0.7", "changefreq": "monthly"},
        {"loc": "/contact", "priority": "0.6", "changefreq": "monthly"},
        {"loc": "/track", "priority": "0.5", "changefreq": "weekly"},
        {"loc": "/privacy", "priority": "0.3", "changefreq": "yearly"},
        {"loc": "/terms", "priority": "0.3", "changefreq": "yearly"},
        {"loc": "/shipping", "priority": "0.4", "changefreq": "monthly"},
        {"loc": "/returns", "priority": "0.4", "changefreq": "monthly"},
    ]
    
    # Get all active products
    products = await db.products.find({"status": "active"}, {"_id": 0, "id": 1, "updated_at": 1}).to_list(1000)
    
    # Get all active categories
    categories = await db.categories.find({"is_active": True}, {"_id": 0, "name": 1}).to_list(100)
    
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    xml_content = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml_content += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    
    # Add static pages
    for page in static_pages:
        xml_content += f'''  <url>
    <loc>{base_url}{page["loc"]}</loc>
    <lastmod>{now}</lastmod>
    <changefreq>{page["changefreq"]}</changefreq>
    <priority>{page["priority"]}</priority>
  </url>\n'''
    
    # Add category pages
    for cat in categories:
        xml_content += f'''  <url>
    <loc>{base_url}/shop?category={cat["name"].replace(" ", "%20")}</loc>
    <lastmod>{now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>\n'''
    
    # Add product pages
    for product in products:
        last_mod = product.get('updated_at', now)
        if isinstance(last_mod, str) and 'T' in last_mod:
            last_mod = last_mod.split('T')[0]
        xml_content += f'''  <url>
    <loc>{base_url}/product/{product["id"]}</loc>
    <lastmod>{last_mod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n'''
    
    xml_content += '</urlset>'
    
    return Response(content=xml_content, media_type="application/xml")

@api_router.get("/robots.txt")
async def robots_txt():
    """Generate robots.txt"""
    base_url = os.environ.get('FRONTEND_URL', 'https://finview-admin.preview.emergentagent.com')
    content = f"""User-agent: *
Allow: /
Disallow: /admin
Disallow: /checkout
Disallow: /dashboard
Disallow: /cart
Disallow: /auth

Sitemap: {base_url}/api/sitemap.xml
"""
    return Response(content=content, media_type="text/plain")

# ============= APScheduler Background Tasks =============
async def process_abandoned_carts_job():
    """Background job to process abandoned carts and send recovery emails"""
    try:
        settings = await db.settings.find_one({"type": "abandoned_cart"}, {"_id": 0})
        if not settings or not settings.get("enabled", True):
            return
        
        now = datetime.now(timezone.utc)
        first_delay = timedelta(hours=settings.get("first_email_delay_hours", 1))
        second_delay = timedelta(hours=settings.get("second_email_delay_hours", 24))
        
        # Process first email (1 hour abandoned)
        first_cutoff = (now - first_delay).isoformat()
        first_email_carts = await db.cart_tracking.find({
            "last_activity": {"$lt": first_cutoff},
            "items_count": {"$gt": 0},
            "converted": False,
            "first_email_sent": {"$exists": False}
        }, {"_id": 0}).to_list(50)
        
        for cart in first_email_carts:
            user = await db.users.find_one({"id": cart["user_id"]}, {"_id": 0})
            if not user or not user.get("email"):
                continue
            
            cart_items = []
            for item in cart.get("items", []):
                product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
                if product:
                    cart_items.append({
                        "name": product["name"],
                        "image": product.get("images", [""])[0],
                        "size": item.get("size", "-"),
                        "quantity": item.get("quantity", 1),
                        "price": product["price"]
                    })
            
            if cart_items:
                coupon = None
                if settings.get("first_email_coupon_id"):
                    coupon = await db.coupons.find_one({"id": settings["first_email_coupon_id"]}, {"_id": 0})
                
                from email_templates import abandoned_cart_email
                subject, html = abandoned_cart_email(user, cart_items, {"is_24hr_email": False, "coupon": coupon})
                if await send_email(user["email"], subject, html):
                    await db.cart_tracking.update_one(
                        {"id": cart["id"]},
                        {"$set": {"first_email_sent": now.isoformat()}}
                    )
                    logging.info(f"Sent 1hr recovery email to {user['email']}")
        
        # Process second email (24 hour abandoned)
        second_cutoff = (now - second_delay).isoformat()
        second_email_carts = await db.cart_tracking.find({
            "last_activity": {"$lt": second_cutoff},
            "items_count": {"$gt": 0},
            "converted": False,
            "first_email_sent": {"$exists": True},
            "second_email_sent": {"$exists": False}
        }, {"_id": 0}).to_list(50)
        
        for cart in second_email_carts:
            user = await db.users.find_one({"id": cart["user_id"]}, {"_id": 0})
            if not user or not user.get("email"):
                continue
            
            cart_items = []
            for item in cart.get("items", []):
                product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
                if product:
                    cart_items.append({
                        "name": product["name"],
                        "image": product.get("images", [""])[0],
                        "size": item.get("size", "-"),
                        "quantity": item.get("quantity", 1),
                        "price": product["price"]
                    })
            
            if cart_items:
                coupon = None
                if settings.get("second_email_coupon_id"):
                    coupon = await db.coupons.find_one({"id": settings["second_email_coupon_id"]}, {"_id": 0})
                
                from email_templates import abandoned_cart_email
                subject, html = abandoned_cart_email(user, cart_items, {"is_24hr_email": True, "coupon": coupon})
                if await send_email(user["email"], subject, html):
                    await db.cart_tracking.update_one(
                        {"id": cart["id"]},
                        {"$set": {"second_email_sent": now.isoformat()}}
                    )
                    logging.info(f"Sent 24hr recovery email to {user['email']}")
        
    except Exception as e:
        logging.error(f"Abandoned cart job error: {str(e)}")

# ============= GST & Accounting System =============

def get_default_gst_settings():
    """Return default GST settings"""
    return {
        "type": "gst_settings",
        "business_name": "",
        "gstin": "",
        "pan": "",
        "state_code": "27",
        "address": "",
        "city": "",
        "pincode": "",
        "phone": "",
        "email": "",
        "bank_name": "",
        "bank_account": "",
        "bank_ifsc": "",
        "bank_branch": "",
        "invoice_prefix": "INV",
        "invoice_start_number": 1,
        "current_invoice_number": 1,
        "terms_and_conditions": "Goods once sold will not be taken back.\nSubject to local jurisdiction.",
        "hsn_code_default": "6109",
        "financial_year": "2025-26"
    }

@api_router.get("/admin/gst-settings")
async def get_gst_settings(admin: dict = Depends(get_admin_user)):
    """Get GST and business settings"""
    settings = await db.settings.find_one({"type": "gst_settings"}, {"_id": 0})
    if not settings:
        settings = get_default_gst_settings()
    return settings

@api_router.put("/admin/gst-settings")
async def update_gst_settings(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update GST and business settings"""
    data["type"] = "gst_settings"
    await db.settings.update_one({"type": "gst_settings"}, {"$set": data}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "gst_settings_updated", "GST settings updated")
    return {"message": "GST settings updated"}

@api_router.get("/admin/sale-invoices")
async def get_sale_invoices(
    admin: dict = Depends(get_admin_user),
    from_date: Optional[str] = None,
    to_date: Optional[str] = None
):
    """Get all sale invoices with optional date filter"""
    query = {"type": "sale_invoice"}
    if from_date or to_date:
        date_filter = {}
        if from_date:
            date_filter["$gte"] = from_date
        if to_date:
            date_filter["$lte"] = to_date
        if date_filter:
            query["invoice_date"] = date_filter
    
    invoices = await db.invoices.find(query, {"_id": 0}).sort("invoice_date", -1).to_list(1000)
    return invoices

@api_router.post("/admin/sale-invoices")
async def create_sale_invoice(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a new sale invoice"""
    # Get current invoice number from settings
    settings = await db.settings.find_one({"type": "gst_settings"}, {"_id": 0})
    if not settings:
        settings = get_default_gst_settings()
    
    invoice_number = f"{settings.get('invoice_prefix', 'INV')}-{settings.get('current_invoice_number', 1):06d}"
    
    # Create invoice
    invoice = {
        "id": f"inv_{uuid.uuid4().hex[:12]}",
        "type": "sale_invoice",
        "invoice_number": invoice_number,
        "invoice_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "invoice_type": data.get("invoice_type", "gst"),
        "business_name": settings.get("business_name", ""),
        "business_gstin": settings.get("gstin", ""),
        "business_address": f"{settings.get('address', '')}, {settings.get('city', '')} - {settings.get('pincode', '')}",
        "customer_name": data.get("customer_name", ""),
        "customer_gstin": data.get("customer_gstin", ""),
        "customer_state": data.get("customer_state", ""),
        "customer_address": data.get("customer_address", ""),
        "customer_phone": data.get("customer_phone", ""),
        "customer_email": data.get("customer_email", ""),
        "items": data.get("items", []),
        "taxable_amount": data.get("taxable_amount", 0),
        "total_cgst": data.get("total_cgst", 0),
        "total_sgst": data.get("total_sgst", 0),
        "total_igst": data.get("total_igst", 0),
        "total_gst": data.get("total_gst", 0),
        "total_amount": data.get("total_amount", 0),
        "is_inter_state": data.get("is_inter_state", False),
        "discount_percent": data.get("discount_percent", 0),
        "notes": data.get("notes", ""),
        "terms_and_conditions": settings.get("terms_and_conditions", ""),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin.get("email", "super_admin")
    }
    
    await db.invoices.insert_one({**invoice})
    
    # Update invoice number in settings
    await db.settings.update_one(
        {"type": "gst_settings"},
        {"$inc": {"current_invoice_number": 1}},
        upsert=True
    )
    
    # Update inventory for each item
    for item in data.get("items", []):
        if item.get("product_id") and item.get("quantity"):
            product = await db.products.find_one({"id": item["product_id"]})
            if product:
                # Reduce stock for the size/color
                size = item.get("size")
                color = item.get("color")
                
                if color and product.get("color_variants"):
                    # Find color variant and reduce stock
                    color_variants = product.get("color_variants", [])
                    for variant in color_variants:
                        if variant.get("name") == color and size:
                            variant["stock"][size] = max(0, variant["stock"].get(size, 0) - item["quantity"])
                            break
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {"color_variants": color_variants}}
                    )
                elif size and product.get("stock"):
                    # Legacy stock by size only
                    new_stock = max(0, product["stock"].get(size, 0) - item["quantity"])
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {f"stock.{size}": new_stock}}
                    )
    
    await log_admin_activity(admin.get("email", "super_admin"), "invoice_created", f"Created invoice {invoice_number}")
    
    return {"message": "Invoice created", "invoice_number": invoice_number, "id": invoice["id"]}

@api_router.get("/admin/sale-invoices/{invoice_id}")
async def get_sale_invoice(invoice_id: str, admin: dict = Depends(get_admin_user)):
    """Get single sale invoice"""
    invoice = await db.invoices.find_one({"id": invoice_id, "type": "sale_invoice"}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@api_router.delete("/admin/sale-invoices/{invoice_id}")
async def delete_sale_invoice(invoice_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a sale invoice"""
    invoice = await db.invoices.find_one({"id": invoice_id, "type": "sale_invoice"})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    await db.invoices.delete_one({"id": invoice_id})
    await log_admin_activity(admin.get("email", "super_admin"), "invoice_deleted", f"Deleted invoice {invoice.get('invoice_number')}")
    return {"message": "Invoice deleted"}

# Purchase Invoices
@api_router.get("/admin/purchase-invoices")
async def get_purchase_invoices(admin: dict = Depends(get_admin_user)):
    """Get all purchase invoices"""
    invoices = await db.invoices.find({"type": "purchase_invoice"}, {"_id": 0}).sort("invoice_date", -1).to_list(1000)
    return invoices

@api_router.post("/admin/purchase-invoices")
async def create_purchase_invoice(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a purchase invoice and update inventory"""
    invoice = {
        "id": f"pinv_{uuid.uuid4().hex[:12]}",
        "type": "purchase_invoice",
        "invoice_number": data.get("invoice_number", ""),
        "invoice_date": data.get("invoice_date", datetime.now(timezone.utc).strftime("%Y-%m-%d")),
        "supplier_name": data.get("supplier_name", ""),
        "supplier_gstin": data.get("supplier_gstin", ""),
        "supplier_state": data.get("supplier_state", ""),
        "items": data.get("items", []),
        "taxable_amount": data.get("taxable_amount", 0),
        "total_cgst": data.get("total_cgst", 0),
        "total_sgst": data.get("total_sgst", 0),
        "total_igst": data.get("total_igst", 0),
        "total_gst": data.get("total_gst", 0),
        "total_amount": data.get("total_amount", 0),
        "itc_claimable": data.get("total_gst", 0),  # Input Tax Credit
        "is_inter_state": data.get("is_inter_state", False),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.invoices.insert_one({**invoice})
    
    # Add stock for each item
    for item in data.get("items", []):
        if item.get("product_id") and item.get("quantity"):
            product = await db.products.find_one({"id": item["product_id"]})
            if product:
                size = item.get("size")
                color = item.get("color")
                
                if color and product.get("color_variants"):
                    color_variants = product.get("color_variants", [])
                    for variant in color_variants:
                        if variant.get("name") == color and size:
                            variant["stock"][size] = variant["stock"].get(size, 0) + item["quantity"]
                            break
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {"color_variants": color_variants}}
                    )
                elif size and product.get("stock"):
                    new_stock = product["stock"].get(size, 0) + item["quantity"]
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {f"stock.{size}": new_stock}}
                    )
    
    await log_admin_activity(admin.get("email", "super_admin"), "purchase_invoice_created", f"Created purchase invoice")
    return {"message": "Purchase invoice created", "id": invoice["id"]}

# Credit Notes (Sales Returns)
@api_router.get("/admin/credit-notes")
async def get_credit_notes(admin: dict = Depends(get_admin_user)):
    """Get all credit notes"""
    notes = await db.invoices.find({"type": "credit_note"}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return notes

@api_router.post("/admin/credit-notes")
async def create_credit_note(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create credit note for sales return - reverses GST and restores inventory"""
    settings = await db.settings.find_one({"type": "gst_settings"}, {"_id": 0})
    cn_prefix = "CN"
    cn_number = f"{cn_prefix}-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    
    note = {
        "id": f"cn_{uuid.uuid4().hex[:12]}",
        "type": "credit_note",
        "credit_note_number": cn_number,
        "credit_note_date": data.get("credit_note_date", datetime.now(timezone.utc).isoformat()),
        "original_invoice_id": data.get("original_invoice_id"),
        "original_invoice_number": data.get("original_invoice_number"),
        "customer_name": data.get("customer_name", ""),
        "customer_gstin": data.get("customer_gstin", ""),
        "reason": data.get("reason", "Sales Return"),
        "items": data.get("items", []),
        "taxable_amount": data.get("taxable_amount", 0),
        "total_cgst": data.get("total_cgst", 0),
        "total_sgst": data.get("total_sgst", 0),
        "total_igst": data.get("total_igst", 0),
        "total_gst": data.get("total_gst", 0),
        "total_amount": data.get("total_amount", 0),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.invoices.insert_one({**note})
    
    # Restore inventory for returned items
    for item in data.get("items", []):
        if item.get("product_id") and item.get("quantity"):
            product = await db.products.find_one({"id": item["product_id"]})
            if product:
                size = item.get("size")
                color = item.get("color")
                
                if color and product.get("color_variants"):
                    color_variants = product.get("color_variants", [])
                    for variant in color_variants:
                        if variant.get("name") == color and size:
                            variant["stock"][size] = variant["stock"].get(size, 0) + item["quantity"]
                            break
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {"color_variants": color_variants}}
                    )
                elif size:
                    new_stock = product.get("stock", {}).get(size, 0) + item["quantity"]
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {f"stock.{size}": new_stock}}
                    )
    
    await log_admin_activity(admin.get("email", "super_admin"), "credit_note_created", f"Created credit note {cn_number}")
    return {"message": "Credit note created", "credit_note_number": cn_number}

# Debit Notes (Purchase Returns)
@api_router.post("/admin/debit-notes")
async def create_debit_note(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create debit note for purchase return - reverses ITC and reduces inventory"""
    dn_number = f"DN-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    
    note = {
        "id": f"dn_{uuid.uuid4().hex[:12]}",
        "type": "debit_note",
        "debit_note_number": dn_number,
        "original_invoice_id": data.get("original_invoice_id"),
        "supplier_name": data.get("supplier_name", ""),
        "supplier_gstin": data.get("supplier_gstin", ""),
        "reason": data.get("reason", "Purchase Return"),
        "items": data.get("items", []),
        "taxable_amount": data.get("taxable_amount", 0),
        "total_gst": data.get("total_gst", 0),
        "itc_reversed": data.get("total_gst", 0),  # ITC to be reversed
        "total_amount": data.get("total_amount", 0),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.invoices.insert_one({**note})
    
    # Reduce inventory for returned items
    for item in data.get("items", []):
        if item.get("product_id") and item.get("quantity"):
            product = await db.products.find_one({"id": item["product_id"]})
            if product:
                size = item.get("size")
                if size:
                    new_stock = max(0, product.get("stock", {}).get(size, 0) - item["quantity"])
                    await db.products.update_one(
                        {"id": item["product_id"]},
                        {"$set": {f"stock.{size}": new_stock}}
                    )
    
    return {"message": "Debit note created", "debit_note_number": dn_number}

# GSTR Reports
@api_router.get("/admin/gstr-reports/gstr1")
async def get_gstr1_report(
    admin: dict = Depends(get_admin_user),
    month: Optional[str] = None,
    year: Optional[str] = None
):
    """Generate GSTR-1 report data from sale invoices"""
    # Default to current month/year
    now = datetime.now()
    target_month = int(month) if month else now.month
    target_year = int(year) if year else now.year
    
    start_date = f"{target_year}-{target_month:02d}-01"
    if target_month == 12:
        end_date = f"{target_year + 1}-01-01"
    else:
        end_date = f"{target_year}-{target_month + 1:02d}-01"
    
    invoices = await db.invoices.find({
        "type": "sale_invoice",
        "invoice_date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(10000)
    
    # B2B (Business to Business) - Invoices with GSTIN
    b2b = [inv for inv in invoices if inv.get("customer_gstin")]
    
    # B2C (Business to Consumer) - Invoices without GSTIN
    b2c_large = [inv for inv in invoices if not inv.get("customer_gstin") and inv.get("total_amount", 0) > 250000]
    b2c_small = [inv for inv in invoices if not inv.get("customer_gstin") and inv.get("total_amount", 0) <= 250000]
    
    # Credit notes
    credit_notes = await db.invoices.find({
        "type": "credit_note",
        "created_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(1000)
    
    return {
        "period": f"{target_month:02d}/{target_year}",
        "b2b": {
            "count": len(b2b),
            "taxable_value": sum(inv.get("taxable_amount", 0) for inv in b2b),
            "cgst": sum(inv.get("total_cgst", 0) for inv in b2b),
            "sgst": sum(inv.get("total_sgst", 0) for inv in b2b),
            "igst": sum(inv.get("total_igst", 0) for inv in b2b),
            "invoices": b2b
        },
        "b2c_large": {
            "count": len(b2c_large),
            "taxable_value": sum(inv.get("taxable_amount", 0) for inv in b2c_large),
            "invoices": b2c_large
        },
        "b2c_small": {
            "count": len(b2c_small),
            "taxable_value": sum(inv.get("taxable_amount", 0) for inv in b2c_small),
            "total_gst": sum(inv.get("total_gst", 0) for inv in b2c_small)
        },
        "credit_notes": {
            "count": len(credit_notes),
            "taxable_value": sum(cn.get("taxable_amount", 0) for cn in credit_notes),
            "total_gst": sum(cn.get("total_gst", 0) for cn in credit_notes)
        },
        "summary": {
            "total_invoices": len(invoices),
            "total_taxable": sum(inv.get("taxable_amount", 0) for inv in invoices),
            "total_cgst": sum(inv.get("total_cgst", 0) for inv in invoices),
            "total_sgst": sum(inv.get("total_sgst", 0) for inv in invoices),
            "total_igst": sum(inv.get("total_igst", 0) for inv in invoices),
            "total_gst": sum(inv.get("total_gst", 0) for inv in invoices)
        }
    }

@api_router.get("/admin/gstr-reports/gstr3b")
async def get_gstr3b_report(
    admin: dict = Depends(get_admin_user),
    month: Optional[str] = None,
    year: Optional[str] = None
):
    """Generate GSTR-3B report data"""
    now = datetime.now()
    target_month = int(month) if month else now.month
    target_year = int(year) if year else now.year
    
    start_date = f"{target_year}-{target_month:02d}-01"
    if target_month == 12:
        end_date = f"{target_year + 1}-01-01"
    else:
        end_date = f"{target_year}-{target_month + 1:02d}-01"
    
    # Get sale invoices (outward supplies)
    sales = await db.invoices.find({
        "type": "sale_invoice",
        "invoice_date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(10000)
    
    # Get purchase invoices (inward supplies - for ITC)
    purchases = await db.invoices.find({
        "type": "purchase_invoice",
        "invoice_date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(10000)
    
    # Get credit notes
    credit_notes = await db.invoices.find({
        "type": "credit_note",
        "created_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(1000)
    
    # Get debit notes
    debit_notes = await db.invoices.find({
        "type": "debit_note",
        "created_at": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(1000)
    
    # Calculate outward tax liability
    outward_taxable = sum(inv.get("taxable_amount", 0) for inv in sales)
    outward_cgst = sum(inv.get("total_cgst", 0) for inv in sales)
    outward_sgst = sum(inv.get("total_sgst", 0) for inv in sales)
    outward_igst = sum(inv.get("total_igst", 0) for inv in sales)
    
    # Subtract credit notes
    cn_cgst = sum(cn.get("total_cgst", 0) for cn in credit_notes)
    cn_sgst = sum(cn.get("total_sgst", 0) for cn in credit_notes)
    cn_igst = sum(cn.get("total_igst", 0) for cn in credit_notes)
    
    # Calculate ITC (Input Tax Credit from purchases)
    itc_cgst = sum(inv.get("total_cgst", 0) for inv in purchases)
    itc_sgst = sum(inv.get("total_sgst", 0) for inv in purchases)
    itc_igst = sum(inv.get("total_igst", 0) for inv in purchases)
    
    # Subtract debit notes (ITC reversal)
    dn_itc = sum(dn.get("itc_reversed", 0) for dn in debit_notes)
    
    # Net tax payable
    net_cgst = (outward_cgst - cn_cgst) - itc_cgst
    net_sgst = (outward_sgst - cn_sgst) - itc_sgst
    net_igst = (outward_igst - cn_igst) - itc_igst + dn_itc
    
    return {
        "period": f"{target_month:02d}/{target_year}",
        "outward_supplies": {
            "taxable_value": outward_taxable,
            "cgst": outward_cgst,
            "sgst": outward_sgst,
            "igst": outward_igst,
            "total": outward_cgst + outward_sgst + outward_igst
        },
        "credit_notes": {
            "cgst": cn_cgst,
            "sgst": cn_sgst,
            "igst": cn_igst
        },
        "itc_available": {
            "cgst": itc_cgst,
            "sgst": itc_sgst,
            "igst": itc_igst,
            "total": itc_cgst + itc_sgst + itc_igst
        },
        "itc_reversed": dn_itc,
        "net_tax_payable": {
            "cgst": max(0, net_cgst),
            "sgst": max(0, net_sgst),
            "igst": max(0, net_igst),
            "total": max(0, net_cgst) + max(0, net_sgst) + max(0, net_igst)
        },
        "itc_carry_forward": {
            "cgst": max(0, -net_cgst),
            "sgst": max(0, -net_sgst),
            "igst": max(0, -net_igst)
        }
    }

# Bank Reconciliation
@api_router.post("/admin/bank-reconciliation/upload")
async def upload_bank_statement(
    file: UploadFile,
    admin: dict = Depends(get_admin_user)
):
    """Upload bank statement file for reconciliation"""
    import csv
    import io
    
    content = await file.read()
    
    try:
        # Try to detect bank format and parse
        text_content = content.decode('utf-8')
        reader = csv.DictReader(io.StringIO(text_content))
        
        transactions = []
        for row in reader:
            # Try to map common column names from different banks
            transaction = {
                "id": f"bt_{uuid.uuid4().hex[:12]}",
                "date": row.get("Date") or row.get("Transaction Date") or row.get("Txn Date") or row.get("Value Date", ""),
                "description": row.get("Description") or row.get("Narration") or row.get("Particulars") or row.get("Remarks", ""),
                "reference": row.get("Reference") or row.get("Ref No") or row.get("Chq/Ref No", ""),
                "debit": float(row.get("Debit") or row.get("Withdrawal") or row.get("Dr", 0) or 0),
                "credit": float(row.get("Credit") or row.get("Deposit") or row.get("Cr", 0) or 0),
                "balance": float(row.get("Balance") or row.get("Closing Balance", 0) or 0),
                "matched": False,
                "matched_invoice_id": None
            }
            transactions.append(transaction)
        
        # Store in DB
        statement_id = f"bs_{uuid.uuid4().hex[:12]}"
        await db.bank_statements.insert_one({
            "id": statement_id,
            "filename": file.filename,
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
            "transactions": transactions,
            "total_transactions": len(transactions)
        })
        
        return {
            "message": "Bank statement uploaded",
            "statement_id": statement_id,
            "transactions_count": len(transactions)
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")

@api_router.get("/admin/bank-reconciliation/statements")
async def get_bank_statements(admin: dict = Depends(get_admin_user)):
    """Get all uploaded bank statements"""
    statements = await db.bank_statements.find({}, {"_id": 0, "transactions": 0}).sort("uploaded_at", -1).to_list(100)
    return statements

@api_router.get("/admin/bank-reconciliation/statements/{statement_id}")
async def get_bank_statement(statement_id: str, admin: dict = Depends(get_admin_user)):
    """Get bank statement with transactions"""
    statement = await db.bank_statements.find_one({"id": statement_id}, {"_id": 0})
    if not statement:
        raise HTTPException(status_code=404, detail="Statement not found")
    return statement

@api_router.post("/admin/bank-reconciliation/match")
async def match_transaction(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Match a bank transaction with an invoice"""
    statement_id = data.get("statement_id")
    transaction_id = data.get("transaction_id")
    invoice_id = data.get("invoice_id")
    
    # Update the transaction as matched
    await db.bank_statements.update_one(
        {"id": statement_id, "transactions.id": transaction_id},
        {"$set": {
            "transactions.$.matched": True,
            "transactions.$.matched_invoice_id": invoice_id
        }}
    )
    
    return {"message": "Transaction matched"}

# ============= Security Endpoints =============
@api_router.get("/security/status")
async def get_security_status():
    """Public endpoint to check security status"""
    return {
        "ssl_enforced": True,
        "rate_limiting": True,
        "xss_protection": True,
        "csrf_protection": True,
        "security_headers": True,
        "input_sanitization": True,
        "login_lockout": True,
        "2fa_available": True
    }

@api_router.post("/admin/2fa/setup")
async def setup_2fa(admin: dict = Depends(get_admin_user)):
    """Setup 2FA for admin account"""
    email = admin.get("email", "admin")
    secret = generate_2fa_secret()
    provisioning_uri = get_2fa_provisioning_uri(secret, email)
    
    # Store secret temporarily (user needs to verify before activation)
    await db.admin_2fa_pending.update_one(
        {"email": email},
        {"$set": {"secret": secret, "created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    return {
        "secret": secret,
        "provisioning_uri": provisioning_uri,
        "message": "Scan QR code with authenticator app, then verify with /admin/2fa/verify"
    }

@api_router.post("/admin/2fa/verify")
async def verify_2fa_setup(data: Dict[str, str], admin: dict = Depends(get_admin_user)):
    """Verify and activate 2FA"""
    email = admin.get("email", "admin")
    token = data.get("token", "")
    
    pending = await db.admin_2fa_pending.find_one({"email": email})
    if not pending:
        raise HTTPException(status_code=400, detail="No 2FA setup in progress")
    
    if not verify_2fa_token(pending["secret"], token):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Activate 2FA
    await db.admin_2fa.update_one(
        {"email": email},
        {"$set": {
            "secret": pending["secret"],
            "enabled": True,
            "activated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    await db.admin_2fa_pending.delete_one({"email": email})
    await log_admin_activity(email, "2fa_enabled", "Two-factor authentication enabled")
    
    return {"message": "2FA enabled successfully"}

@api_router.post("/admin/2fa/disable")
async def disable_2fa(data: Dict[str, str], admin: dict = Depends(get_admin_user)):
    """Disable 2FA (requires current 2FA token)"""
    email = admin.get("email", "admin")
    token = data.get("token", "")
    
    tfa = await db.admin_2fa.find_one({"email": email, "enabled": True})
    if not tfa:
        raise HTTPException(status_code=400, detail="2FA is not enabled")
    
    if not verify_2fa_token(tfa["secret"], token):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    await db.admin_2fa.update_one({"email": email}, {"$set": {"enabled": False}})
    await log_admin_activity(email, "2fa_disabled", "Two-factor authentication disabled")
    
    return {"message": "2FA disabled successfully"}

@api_router.get("/admin/2fa/status")
async def get_2fa_status(admin: dict = Depends(get_admin_user)):
    """Check if 2FA is enabled"""
    email = admin.get("email", "admin")
    tfa = await db.admin_2fa.find_one({"email": email, "enabled": True})
    return {"enabled": bool(tfa)}

@api_router.get("/admin/security/blocked-ips")
async def get_blocked_ips(admin: dict = Depends(get_admin_user)):
    """Get list of blocked IPs"""
    blocked = await db.blocked_ips.find({}, {"_id": 0}).to_list(100)
    return blocked

@api_router.post("/admin/security/unblock-ip")
async def unblock_ip(data: Dict[str, str], admin: dict = Depends(get_admin_user)):
    """Unblock an IP address"""
    ip = data.get("ip", "")
    rate_limiter.unblock_ip(ip)
    await db.blocked_ips.delete_one({"ip": ip})
    await log_admin_activity(admin.get("email", "admin"), "ip_unblocked", f"Unblocked IP: {ip}")
    return {"message": f"IP {ip} unblocked"}

# ============= CORS & App Setup =============
# Add security middlewares FIRST (order matters)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

@app.on_event("startup")
async def startup_db_client():
    logging.info("Connected to MongoDB")
    
    # Start APScheduler
    scheduler.add_job(
        process_abandoned_carts_job,
        IntervalTrigger(minutes=15),
        id="abandoned_cart_recovery",
        name="Process abandoned carts and send recovery emails",
        replace_existing=True
    )
    scheduler.start()
    logging.info("APScheduler started - Abandoned cart recovery runs every 15 minutes")

@app.on_event("shutdown")
async def shutdown_db_client():
    scheduler.shutdown(wait=False)
    client.close()
