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

# Create the main app
app = FastAPI(title="THE DHEET CLUB API", version="2.0")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Load products from JSON file (initial seed data)
PRODUCTS_FILE = ROOT_DIR / 'data' / 'products.json'
with open(PRODUCTS_FILE, 'r') as f:
    PRODUCTS_DATA = json.load(f)

# ============= Pydantic Models =============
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

class ProductCreate(BaseModel):
    name: str
    collection: str = ""
    category: str = "Oversized T-Shirts"
    fit_type: str = "Oversized"
    price: int
    sale_price: Optional[int] = None
    description: str = ""
    fabric: str = ""
    fit: str = ""
    philosophy: str = ""
    care: str = ""
    sizes: List[str] = ["S", "M", "L", "XL", "XXL"]
    stock: Dict[str, int] = {}
    images: List[str] = []
    featured: bool = False
    bestseller: bool = False
    limited: bool = False
    status: str = "active"  # active, out_of_stock, hidden
    sku: Optional[str] = None
    type: str = ""

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    collection: Optional[str] = None
    category: Optional[str] = None
    fit_type: Optional[str] = None
    price: Optional[int] = None
    sale_price: Optional[int] = None
    description: Optional[str] = None
    fabric: Optional[str] = None
    fit: Optional[str] = None
    philosophy: Optional[str] = None
    care: Optional[str] = None
    sizes: Optional[List[str]] = None
    stock: Optional[Dict[str, int]] = None
    images: Optional[List[str]] = None
    featured: Optional[bool] = None
    bestseller: Optional[bool] = None
    limited: Optional[bool] = None
    status: Optional[str] = None
    sku: Optional[str] = None
    type: Optional[str] = None

class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: str = ""
    image: str = ""
    is_active: bool = True
    display_order: int = 0

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    image: Optional[str] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None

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
    limited: Optional[bool] = None
):
    db_products = await db.products.find({}, {"_id": 0}).to_list(1000)
    products = db_products if db_products else PRODUCTS_DATA.copy()
    
    # Filter out hidden products for public API
    products = [p for p in products if p.get('status', 'active') != 'hidden']
    
    if collection:
        products = [p for p in products if p.get('collection') == collection]
    if category:
        products = [p for p in products if p.get('category') == category or p.get('collection') == category]
    if featured is not None:
        products = [p for p in products if p.get('featured') == featured]
    if bestseller is not None:
        products = [p for p in products if p.get('bestseller') == bestseller]
    if limited is not None:
        products = [p for p in products if p.get('limited') == limited]
    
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
    
    total_stock = sum(sum(p.get('stock', {}).values()) for p in products)
    out_of_stock = len([p for p in products if sum(p.get('stock', {}).values()) == 0])
    
    pending_orders = len([o for o in orders if o.get('status') == 'pending'])
    total_revenue = sum(o.get('total_amount', 0) for o in orders if o.get('status') in ['confirmed', 'shipped', 'delivered'])
    
    return {
        "total_products": len(products),
        "total_stock": total_stock,
        "out_of_stock": out_of_stock,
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
    
    if search:
        search_lower = search.lower()
        products = [p for p in products if search_lower in p.get('name', '').lower() or search_lower in p.get('id', '').lower()]
    
    if category:
        products = [p for p in products if p.get('category') == category or p.get('collection') == category]
    
    if status:
        products = [p for p in products if p.get('status', 'active') == status]
    
    if stock_filter == 'out_of_stock':
        products = [p for p in products if sum(p.get('stock', {}).values()) == 0]
    elif stock_filter == 'low_stock':
        products = [p for p in products if 0 < sum(p.get('stock', {}).values()) <= 10]
    elif stock_filter == 'in_stock':
        products = [p for p in products if sum(p.get('stock', {}).values()) > 0]
    
    return products

@api_router.post("/admin/products")
async def create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    global PRODUCTS_DATA
    product_id = product.sku or f"prod_{str(uuid.uuid4())[:8]}"
    
    # Auto-set status based on stock
    total_stock = sum(product.stock.values()) if product.stock else 0
    auto_status = product.status if product.status != "active" else ("out_of_stock" if total_stock == 0 else "active")
    
    product_doc = {
        "id": product_id,
        **product.dict(),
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
    new_product = {**original, "id": new_id, "name": f"{original['name']} (Copy)", "created_at": datetime.now(timezone.utc).isoformat()}
    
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
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be less than 5MB")
    
    base64_content = base64.b64encode(content).decode('utf-8')
    data_url = f"data:{file.content_type};base64,{base64_content}"
    
    image_id = f"img_{str(uuid.uuid4())[:8]}"
    await db.images.insert_one({
        "id": image_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "data": data_url,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"url": data_url, "image_id": image_id, "filename": file.filename}

# ============= Admin Category Management =============
@api_router.get("/admin/categories")
async def get_categories(admin: dict = Depends(get_admin_user)):
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    if not categories:
        # Create default categories
        defaults = [
            {"id": "cat_oversized", "name": "Oversized T-Shirts", "slug": "oversized", "description": "Oversized / relaxed fits", "is_active": True, "display_order": 1},
            {"id": "cat_regular", "name": "Regular Fit T-Shirts", "slug": "regular", "description": "Standard everyday fit", "is_active": True, "display_order": 2},
            {"id": "cat_typography", "name": "Typography T-Shirts", "slug": "typography", "description": "Word-based designs", "is_active": True, "display_order": 3}
        ]
        for cat in defaults:
            await db.categories.insert_one(cat)
        categories = defaults
    return categories

@api_router.get("/categories")
async def get_public_categories():
    categories = await db.categories.find({"is_active": True}, {"_id": 0}).to_list(100)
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
    update_data = {"status": update.status, "updated_at": datetime.now(timezone.utc).isoformat()}
    
    if update.tracking_number:
        update_data["tracking_number"] = update.tracking_number
    if update.courier:
        update_data["courier"] = update.courier
    if update.notes:
        update_data["admin_notes"] = update.notes
    
    await db.orders.update_one({"id": order_id}, {"$set": update_data})
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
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
        "status": "requested",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.returns.insert_one(return_doc)
    return {"message": "Return request submitted", "return": {k: v for k, v in return_doc.items() if k != '_id'}}

@api_router.put("/admin/returns/{return_id}")
async def update_return_status(return_id: str, update: ReturnStatusUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {"status": update.status, "updated_at": datetime.now(timezone.utc).isoformat()}
    if update.admin_notes:
        update_data["admin_notes"] = update.admin_notes
    if update.refund_amount:
        update_data["refund_amount"] = update.refund_amount
    
    await db.returns.update_one({"id": return_id}, {"$set": update_data})
    updated = await db.returns.find_one({"id": return_id}, {"_id": 0})
    return {"message": "Return updated", "return": updated}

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

@api_router.delete("/admin/delivery-partners/{partner_id}")
async def delete_delivery_partner(partner_id: str, admin: dict = Depends(get_admin_user)):
    await db.delivery_partners.delete_one({"id": partner_id})
    return {"message": "Delivery partner deleted"}

# ============= Admin Store Settings =============
@api_router.get("/admin/settings")
async def get_store_settings(admin: dict = Depends(get_admin_user)):
    settings = await db.settings.find_one({"type": "store"}, {"_id": 0})
    if not settings:
        settings = {"type": "store", "store_name": "THE DHEET CLUB", "cod_enabled": True, "cod_fee": 150, "store_paused": False, "min_order_amount": 0}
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
    
    tracking_info = {
        "order_id": order['id'],
        "status": order.get('status', 'pending'),
        "tracking_number": order.get('tracking_number'),
        "courier": order.get('courier'),
        "items": order.get('items', []),
        "created_at": order.get('created_at'),
        "updated_at": order.get('updated_at')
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
@api_router.post("/coupons/validate")
@api_router.post("/apply-coupon")
async def validate_coupon(coupon_data: CouponApply):
    coupon_code = coupon_data.coupon_code or coupon_data.code
    if not coupon_code:
        raise HTTPException(status_code=400, detail="Coupon code is required")
    
    coupon = await db.coupons.find_one({"code": coupon_code.upper()}, {"_id": 0})
    if not coupon:
        raise HTTPException(status_code=400, detail="Invalid coupon code")
    
    if not coupon.get('is_active', True):
        raise HTTPException(status_code=400, detail="Coupon is no longer active")
    
    if coupon_data.cart_total < coupon.get('min_cart_value', 0):
        raise HTTPException(status_code=400, detail=f"Minimum order of ₹{coupon['min_cart_value']} required")
    
    if coupon['discount_type'] == 'percentage':
        discount = int(coupon_data.cart_total * coupon['discount_value'] / 100)
    else:
        discount = coupon['discount_value']
    
    return {"valid": True, "discount_amount": discount, "coupon_code": coupon_code.upper(), "final_amount": coupon_data.cart_total - discount}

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
                break
    
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    # Clear cart
    await db.cart.delete_many({"user_id": current_user['id']})
    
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

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
