from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field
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
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-super-secret-jwt-key')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 30

# Admin Config
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'Mayuronkarstore@9')

# Resend Config
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Razorpay Config
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# Shiprocket Config
SHIPROCKET_EMAIL = os.environ.get('SHIPROCKET_EMAIL', '')
SHIPROCKET_PASSWORD = os.environ.get('SHIPROCKET_PASSWORD', '')
SHIPROCKET_BASE_URL = "https://apiv2.shiprocket.in"
shiprocket_token = None
shiprocket_token_expiry = None

# APScheduler for background tasks
scheduler = AsyncIOScheduler()

# Create the main app
app = FastAPI(title="THE DHEET CLUB API", version="3.0")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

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
    category: str = "Oversized T-Shirts"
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
    stock: Dict[str, int] = {}
    low_stock_threshold: int = 5  # Warning when stock falls below
    images: List[str] = []
    color_variants: List[Dict[str, Any]] = []  # [{color: "Black", images: [...], stock: {...}}]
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
    color_variants: Optional[List[Dict[str, Any]]] = None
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
    code: str
    tracking_url: str = ""
    is_active: bool = True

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

def create_admin_token():
    payload = {
        "role": "admin",
        "exp": datetime.now(timezone.utc) + timedelta(hours=24)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_admin_token(token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("role") == "admin"
    except:
        return False

async def get_admin_user(authorization: str = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Admin authentication required")
    token = authorization.replace("Bearer ", "")
    if not verify_admin_token(token):
        raise HTTPException(status_code=401, detail="Invalid or expired admin token")
    return {"role": "admin"}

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
        products = [p for p in products if p.get('category') == category or p.get('collection') == category]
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
async def admin_login(credentials: AdminLogin):
    if credentials.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid admin password")
    token = create_admin_token()
    return {"token": token, "message": "Admin login successful"}

@api_router.get("/admin/verify")
async def verify_admin(admin: dict = Depends(get_admin_user)):
    return {"valid": True, "role": "admin"}

# ============= Admin Dashboard Stats =============
@api_router.get("/admin/dashboard")
async def admin_dashboard(admin: dict = Depends(get_admin_user)):
    products = await db.products.find({}, {"_id": 0}).to_list(1000)
    if not products:
        products = PRODUCTS_DATA
    
    orders = await db.orders.find({}, {"_id": 0}).to_list(1000)
    returns = await db.returns.find({}, {"_id": 0}).to_list(1000)
    
    # Get store settings for low stock threshold
    settings = await db.settings.find_one({"type": "store"}, {"_id": 0})
    low_stock_threshold = settings.get('low_stock_threshold', 5) if settings else 5
    
    total_stock = sum(sum(p.get('stock', {}).values()) for p in products)
    out_of_stock = len([p for p in products if sum(p.get('stock', {}).values()) == 0])
    low_stock = len([p for p in products if 0 < sum(p.get('stock', {}).values()) <= p.get('low_stock_threshold', low_stock_threshold)])
    
    pending_orders = len([o for o in orders if o.get('status') == 'pending'])
    total_revenue = sum(o.get('total_amount', 0) for o in orders if o.get('status') in ['confirmed', 'shipped', 'delivered'])
    
    # Low stock products list
    low_stock_products = [
        {"id": p['id'], "name": p['name'], "stock": sum(p.get('stock', {}).values())}
        for p in products 
        if 0 < sum(p.get('stock', {}).values()) <= p.get('low_stock_threshold', low_stock_threshold)
    ][:10]
    
    return {
        "total_products": len(products),
        "total_stock": total_stock,
        "out_of_stock": out_of_stock,
        "low_stock": low_stock,
        "low_stock_products": low_stock_products,
        "total_orders": len(orders),
        "pending_orders": pending_orders,
        "total_revenue": total_revenue,
        "pending_returns": len([r for r in returns if r.get('status') == 'requested']),
        "recent_orders": orders[:5] if orders else []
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

@api_router.put("/admin/categories/reorder")
async def reorder_categories(order: List[Dict[str, Any]], admin: dict = Depends(get_admin_user)):
    for item in order:
        await db.categories.update_one({"id": item['id']}, {"$set": {"display_order": item['display_order']}})
    return {"message": "Categories reordered"}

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
    abandoned_cart_email, order_status_update_email
)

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
    subject, html = order_confirmation_email(order, items)
    await send_email(user_email, subject, html)

async def send_order_status_email(order: dict, new_status: str, tracking_number: str = None, courier: str = None):
    """Send order status update email"""
    user = await db.users.find_one({"id": order['user_id']}, {"_id": 0, "email": 1})
    if not user:
        return
    
    if new_status == 'shipped' and tracking_number:
        subject, html = order_shipped_email(order, tracking_number, courier)
    elif new_status == 'delivered':
        subject, html = order_delivered_email(order)
    else:
        subject, html = order_status_update_email(order, new_status)
    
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
    
    subject, html = abandoned_cart_email(user, cart_items, {"is_24hr_email": True, "coupon": coupon})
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

# ============= SEO & Sitemap =============
from fastapi.responses import Response

@api_router.get("/sitemap.xml")
async def generate_sitemap():
    """Generate dynamic sitemap.xml"""
    base_url = os.environ.get('FRONTEND_URL', 'https://dheet-club.preview.emergentagent.com')
    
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
    base_url = os.environ.get('FRONTEND_URL', 'https://dheet-club.preview.emergentagent.com')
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

# ============= Shiprocket Integration =============
class ShiprocketService:
    """Service class for Shiprocket API integration"""
    
    def __init__(self):
        self.base_url = SHIPROCKET_BASE_URL
        self.email = SHIPROCKET_EMAIL
        self.password = SHIPROCKET_PASSWORD
        self.token = None
        self.token_expiry = None
    
    def get_auth_token(self) -> str:
        """Get or refresh Shiprocket auth token (valid for 240 hours)"""
        if self.token and self.token_expiry and datetime.now(timezone.utc) < self.token_expiry:
            return self.token
        
        if not self.email or not self.password:
            raise HTTPException(status_code=500, detail="Shiprocket credentials not configured")
        
        try:
            response = requests.post(
                f"{self.base_url}/v1/external/auth/login",
                json={"email": self.email, "password": self.password},
                timeout=10
            )
            response.raise_for_status()
            data = response.json()
            self.token = data.get("token")
            self.token_expiry = datetime.now(timezone.utc) + timedelta(hours=230)
            return self.token
        except Exception as e:
            logging.error(f"Shiprocket auth failed: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Shiprocket auth failed: {str(e)}")
    
    def get_headers(self) -> Dict[str, str]:
        """Get request headers with auth token"""
        token = self.get_auth_token()
        return {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
    
    def get_courier_serviceability(self, pickup_postcode: str, delivery_postcode: str, weight: float = 1.0, cod: int = 1) -> List[Dict]:
        """Get available couriers and rates for a shipment"""
        try:
            response = requests.get(
                f"{self.base_url}/v1/external/courier/serviceability/",
                params={"pickup_postcode": pickup_postcode, "delivery_postcode": delivery_postcode, "weight": weight, "cod": cod},
                headers=self.get_headers(),
                timeout=10
            )
            response.raise_for_status()
            return response.json().get("data", {}).get("available_courier_companies", [])
        except Exception as e:
            logging.error(f"Shiprocket courier check failed: {str(e)}")
            return []
    
    def create_order(self, order_data: Dict) -> Dict:
        """Create a new order in Shiprocket"""
        payload = {
            "order_id": order_data.get("order_id"),
            "order_date": order_data.get("order_date", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")),
            "pickup_location": order_data.get("pickup_location", "Primary"),
            "billing_customer_name": order_data.get("customer_name"),
            "billing_last_name": order_data.get("customer_last_name", ""),
            "billing_address": order_data.get("address"),
            "billing_city": order_data.get("city"),
            "billing_pincode": order_data.get("postal_code"),
            "billing_state": order_data.get("state"),
            "billing_country": order_data.get("country", "India"),
            "billing_email": order_data.get("email"),
            "billing_phone": order_data.get("phone"),
            "shipping_is_billing": True,
            "order_items": order_data.get("items", []),
            "payment_method": order_data.get("payment_method", "Prepaid"),
            "sub_total": order_data.get("subtotal", 0),
            "length": order_data.get("length", 20),
            "breadth": order_data.get("breadth", 15),
            "height": order_data.get("height", 5),
            "weight": order_data.get("weight", 0.5)
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/v1/external/orders/create/adhoc",
                json=payload,
                headers=self.get_headers(),
                timeout=15
            )
            response.raise_for_status()
            data = response.json()
            return {"success": True, "shiprocket_order_id": data.get("order_id"), "shipment_id": data.get("shipment_id")}
        except Exception as e:
            logging.error(f"Shiprocket order creation failed: {str(e)}")
            return {"success": False, "error": str(e)}
    
    def assign_courier(self, shipment_id: int, courier_id: int) -> Dict:
        """Assign a courier and get AWB number"""
        try:
            response = requests.post(
                f"{self.base_url}/v1/external/courier/assign/awb",
                json={"shipment_id": shipment_id, "courier_id": courier_id},
                headers=self.get_headers(),
                timeout=10
            )
            response.raise_for_status()
            data = response.json()
            return {"success": True, "awb_code": data.get("response", {}).get("data", {}).get("awb_code"), "courier_name": data.get("response", {}).get("data", {}).get("courier_name")}
        except Exception as e:
            logging.error(f"Shiprocket courier assignment failed: {str(e)}")
            return {"success": False, "error": str(e)}
    
    def get_tracking(self, awb_code: str) -> Dict:
        """Get tracking details for a shipment"""
        try:
            response = requests.get(
                f"{self.base_url}/v1/external/courier/track/awb/{awb_code}",
                headers=self.get_headers(),
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logging.error(f"Shiprocket tracking failed: {str(e)}")
            return {"error": str(e)}
    
    def cancel_order(self, order_ids: List[int]) -> Dict:
        """Cancel one or more orders"""
        try:
            response = requests.post(
                f"{self.base_url}/v1/external/orders/cancel/",
                json={"ids": order_ids},
                headers=self.get_headers(),
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logging.error(f"Shiprocket cancel failed: {str(e)}")
            return {"error": str(e)}
    
    def generate_label(self, shipment_id: int) -> Dict:
        """Generate shipping label PDF"""
        try:
            response = requests.post(
                f"{self.base_url}/v1/external/courier/generate/label",
                json={"shipment_id": [shipment_id]},
                headers=self.get_headers(),
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logging.error(f"Shiprocket label generation failed: {str(e)}")
            return {"error": str(e)}

# Initialize Shiprocket service
shiprocket_service = ShiprocketService()

# ============= Shiprocket Admin Endpoints =============
class ShiprocketSettings(BaseModel):
    email: str
    password: str
    pickup_location: str = "Primary"
    auto_ship: bool = False

@api_router.get("/admin/shiprocket/settings")
async def get_shiprocket_settings(admin: dict = Depends(get_admin_user)):
    """Get Shiprocket integration settings"""
    settings = await db.settings.find_one({"type": "shiprocket"}, {"_id": 0})
    if not settings:
        settings = {"type": "shiprocket", "email": "", "password": "", "pickup_location": "Primary", "auto_ship": False, "connected": False}
    # Mask password
    if settings.get("password"):
        settings["password"] = "********"
        settings["connected"] = True
    return settings

@api_router.put("/admin/shiprocket/settings")
async def update_shiprocket_settings(settings: ShiprocketSettings, admin: dict = Depends(get_admin_user)):
    """Update Shiprocket integration settings"""
    # Only update password if it's not masked
    update_data = settings.dict()
    if update_data.get("password") == "********":
        existing = await db.settings.find_one({"type": "shiprocket"}, {"_id": 0})
        if existing:
            update_data["password"] = existing.get("password", "")
    
    await db.settings.update_one({"type": "shiprocket"}, {"$set": update_data}, upsert=True)
    
    # Update service credentials
    global SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD
    SHIPROCKET_EMAIL = update_data.get("email", "")
    SHIPROCKET_PASSWORD = update_data.get("password", "")
    shiprocket_service.email = SHIPROCKET_EMAIL
    shiprocket_service.password = SHIPROCKET_PASSWORD
    shiprocket_service.token = None
    
    return {"message": "Shiprocket settings updated"}

@api_router.post("/admin/shiprocket/test-connection")
async def test_shiprocket_connection(admin: dict = Depends(get_admin_user)):
    """Test Shiprocket API connection"""
    try:
        shiprocket_service.token = None  # Force new auth
        token = shiprocket_service.get_auth_token()
        return {"success": True, "message": "Connected to Shiprocket successfully"}
    except Exception as e:
        return {"success": False, "message": str(e)}

@api_router.get("/admin/shiprocket/couriers")
async def get_shiprocket_couriers(pickup_pincode: str, delivery_pincode: str, weight: float = 0.5, admin: dict = Depends(get_admin_user)):
    """Get available couriers for a shipment"""
    couriers = shiprocket_service.get_courier_serviceability(pickup_pincode, delivery_pincode, weight)
    return {"couriers": couriers}

@api_router.post("/admin/orders/{order_id}/ship-with-shiprocket")
async def ship_order_with_shiprocket(order_id: str, courier_id: Optional[int] = None, admin: dict = Depends(get_admin_user)):
    """Create shipment in Shiprocket for an order"""
    # Get order
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Get user
    user = await db.users.find_one({"id": order.get("user_id")}, {"_id": 0})
    
    # Get settings for pickup location
    sr_settings = await db.settings.find_one({"type": "shiprocket"}, {"_id": 0})
    
    # Prepare items for Shiprocket
    items = []
    for item in order.get("items", []):
        product = await db.products.find_one({"id": item.get("product_id")}, {"_id": 0})
        items.append({
            "name": product.get("name", "Product") if product else item.get("name", "Product"),
            "sku": product.get("sku", item.get("product_id")) if product else item.get("product_id"),
            "units": item.get("quantity", 1),
            "selling_price": str(item.get("price", 0)),
            "discount": "",
            "tax": "",
            "hsn": ""
        })
    
    # Create order in Shiprocket
    address = order.get("address", {})
    order_data = {
        "order_id": order_id,
        "customer_name": address.get("full_name", user.get("name", "")),
        "email": user.get("email", ""),
        "phone": address.get("phone", ""),
        "address": address.get("address_line1", "") + " " + address.get("address_line2", ""),
        "city": address.get("city", ""),
        "state": address.get("state", ""),
        "postal_code": address.get("pincode", ""),
        "pickup_location": sr_settings.get("pickup_location", "Primary") if sr_settings else "Primary",
        "items": items,
        "payment_method": "COD" if order.get("payment_method") == "cod" else "Prepaid",
        "subtotal": order.get("total_amount", 0)
    }
    
    result = shiprocket_service.create_order(order_data)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to create shipment"))
    
    # If courier_id provided, assign it
    awb_code = None
    courier_name = None
    if courier_id and result.get("shipment_id"):
        assign_result = shiprocket_service.assign_courier(result.get("shipment_id"), courier_id)
        if assign_result.get("success"):
            awb_code = assign_result.get("awb_code")
            courier_name = assign_result.get("courier_name")
    
    # Update order with Shiprocket details
    update_data = {
        "shiprocket_order_id": result.get("shiprocket_order_id"),
        "shiprocket_shipment_id": result.get("shipment_id"),
        "status": "shipped" if awb_code else "processing",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    if awb_code:
        update_data["tracking_number"] = awb_code
        update_data["courier"] = courier_name
    
    await db.orders.update_one({"id": order_id}, {"$set": update_data})
    
    return {
        "success": True,
        "shiprocket_order_id": result.get("shiprocket_order_id"),
        "shipment_id": result.get("shipment_id"),
        "awb_code": awb_code,
        "courier_name": courier_name
    }

@api_router.get("/admin/shiprocket/track/{awb_code}")
async def track_shiprocket_shipment(awb_code: str, admin: dict = Depends(get_admin_user)):
    """Get tracking details from Shiprocket"""
    tracking = shiprocket_service.get_tracking(awb_code)
    return tracking

# ============= Shiprocket Webhook =============
@api_router.post("/webhooks/shiprocket")
async def shiprocket_webhook(request_data: Dict[str, Any]):
    """Receive tracking updates from Shiprocket"""
    try:
        awb = request_data.get("awb")
        current_status = request_data.get("current_status")
        current_status_id = request_data.get("current_status_id")
        shipment_id = request_data.get("shipment_id")
        
        if not awb:
            return {"status": "ok", "message": "No AWB provided"}
        
        # Map Shiprocket status to our status
        status_map = {
            "6": "shipped",      # Shipped
            "7": "delivered",    # Delivered
            "8": "cancelled",    # Cancelled
            "9": "in_transit",   # RTO initiated
            "17": "in_transit",  # Out for pickup
            "18": "shipped",     # Picked up
            "19": "in_transit",  # In Transit
            "38": "out_for_delivery",  # Out for delivery
        }
        
        new_status = status_map.get(str(current_status_id), "in_transit")
        
        # Find and update order
        order = await db.orders.find_one({"tracking_number": awb}, {"_id": 0})
        if order:
            # Add tracking event
            tracking_event = {
                "id": str(uuid.uuid4()),
                "status": new_status,
                "description": current_status,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "added_by": "shiprocket_webhook"
            }
            
            await db.orders.update_one(
                {"tracking_number": awb},
                {
                    "$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()},
                    "$push": {"tracking_history": tracking_event}
                }
            )
            
            # Send email notification if status changed significantly
            email_settings = await db.settings.find_one({"type": "email_notifications"}, {"_id": 0})
            if email_settings:
                if new_status == "shipped" and email_settings.get("order_shipped", True):
                    await send_order_status_email(order, "shipped", awb, order.get("courier"))
                elif new_status == "delivered" and email_settings.get("order_delivered", True):
                    await send_order_status_email(order, "delivered")
        
        return {"status": "ok", "message": "Webhook processed"}
    except Exception as e:
        logging.error(f"Shiprocket webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}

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

async def sync_shiprocket_tracking_job():
    """Background job to sync tracking updates from Shiprocket"""
    try:
        # Get orders with tracking numbers that are in transit
        orders = await db.orders.find({
            "tracking_number": {"$exists": True, "$ne": None},
            "status": {"$in": ["shipped", "in_transit", "out_for_delivery", "processing"]}
        }, {"_id": 0, "id": 1, "tracking_number": 1, "status": 1}).to_list(100)
        
        for order in orders:
            try:
                tracking = shiprocket_service.get_tracking(order["tracking_number"])
                if tracking and not tracking.get("error"):
                    tracking_data = tracking.get("tracking_data", {})
                    current_status = tracking_data.get("track_status")
                    
                    # Map status and update if changed
                    status_map = {
                        "6": "shipped",
                        "7": "delivered",
                        "8": "cancelled",
                        "17": "in_transit",
                        "18": "shipped",
                        "19": "in_transit",
                        "38": "out_for_delivery",
                    }
                    
                    if current_status and str(current_status) in status_map:
                        new_status = status_map[str(current_status)]
                        if new_status != order["status"]:
                            await db.orders.update_one(
                                {"id": order["id"]},
                                {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
                            )
            except Exception as e:
                logging.error(f"Failed to sync tracking for order {order['id']}: {str(e)}")
                continue
                
    except Exception as e:
        logging.error(f"Shiprocket sync job error: {str(e)}")

# ============= CORS & App Setup =============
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
    
    # Load Shiprocket credentials from database
    sr_settings = await db.settings.find_one({"type": "shiprocket"}, {"_id": 0})
    if sr_settings:
        shiprocket_service.email = sr_settings.get("email", "")
        shiprocket_service.password = sr_settings.get("password", "")
    
    # Start APScheduler
    scheduler.add_job(
        process_abandoned_carts_job,
        IntervalTrigger(minutes=15),
        id="abandoned_cart_recovery",
        name="Process abandoned carts and send recovery emails",
        replace_existing=True
    )
    scheduler.add_job(
        sync_shiprocket_tracking_job,
        IntervalTrigger(hours=1),
        id="shiprocket_tracking_sync",
        name="Sync tracking updates from Shiprocket",
        replace_existing=True
    )
    scheduler.start()
    logging.info("APScheduler started - Abandoned cart recovery runs every 15 minutes, Shiprocket sync runs every hour")

@app.on_event("shutdown")
async def shutdown_db_client():
    scheduler.shutdown(wait=False)
    client.close()
