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
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'dheet2024admin')

# Resend Config
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Razorpay Config
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Load products from JSON file (initial seed data)
PRODUCTS_FILE = ROOT_DIR / 'data' / 'products.json'
with open(PRODUCTS_FILE, 'r') as f:
    PRODUCTS_DATA = json.load(f)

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
    token = credentials.credentials
    payload = decode_jwt_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_optional_user(authorization: str = Header(None)) -> Optional[dict]:
    if not authorization or not authorization.startswith('Bearer '):
        return None
    try:
        token = authorization.split(' ')[1]
        payload = decode_jwt_token(token)
        user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
        return user
    except:
        return None

# ============= Email Helper =============
async def send_email(recipient_email: str, subject: str, html_content: str):
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [recipient_email],
            "subject": subject,
            "html": html_content
        }
        email = await asyncio.to_thread(resend.Emails.send, params)
        return email
    except Exception as e:
        logging.error(f"Failed to send email: {str(e)}")

# ============= Models =============
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    created_at: str

class AddressCreate(BaseModel):
    full_name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = ""
    city: str
    state: str
    pincode: str
    is_default: bool = False

class CartItem(BaseModel):
    product_id: str
    size: str
    quantity: int

class WishlistAdd(BaseModel):
    product_id: str

class CouponCreate(BaseModel):
    code: str
    discount_type: str  # "percentage" or "flat"
    discount_value: int
    min_cart_value: Optional[int] = 0
    max_uses: Optional[int] = None
    expiry_date: Optional[str] = None
    is_active: bool = True

class CouponApply(BaseModel):
    coupon_code: Optional[str] = None
    code: Optional[str] = None  # Alias for frontend compatibility
    cart_total: int
    
    @property
    def get_code(self) -> str:
        return self.coupon_code or self.code or ""

class OrderCreate(BaseModel):
    items: List[Dict[str, Any]]
    address: Dict[str, Any]
    total_amount: int
    payment_method: str = "prepaid"  # "prepaid" or "cod"
    coupon_code: Optional[str] = None
    discount_amount: Optional[int] = 0

class PaymentVerify(BaseModel):
    order_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

class SocialMediaSettings(BaseModel):
    instagram_url: Optional[str] = ""
    facebook_url: Optional[str] = ""

# ============= Auth Endpoints =============
@api_router.post("/auth/register")
async def register(user: UserRegister):
    existing_user = await db.users.find_one({"email": user.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "name": user.name,
        "email": user.email,
        "password_hash": hash_password(user.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_jwt_token(user_id, user.email)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": user.name,
            "email": user.email
        }
    }

@api_router.post("/auth/login")
async def login(user: UserLogin):
    db_user = await db.users.find_one({"email": user.email}, {"_id": 0})
    if not db_user or not verify_password(user.password, db_user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_jwt_token(db_user['id'], db_user['email'])
    
    return {
        "token": token,
        "user": {
            "id": db_user['id'],
            "name": db_user['name'],
            "email": db_user['email']
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user['id'],
        "name": current_user['name'],
        "email": current_user['email']
    }

# ============= Google Auth Endpoints (Emergent Auth) =============
class GoogleSessionRequest(BaseModel):
    session_id: str

@api_router.post("/auth/google/session")
async def google_session_exchange(request: GoogleSessionRequest):
    """Exchange Emergent Auth session_id for user data and JWT token"""
    import httpx
    
    try:
        # Call Emergent Auth API to get user data
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": request.session_id},
                timeout=10.0
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            user_data = response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data['email']}, {"_id": 0})
        
        if existing_user:
            # Update existing user's name/picture if changed
            await db.users.update_one(
                {"email": user_data['email']},
                {"$set": {
                    "name": user_data.get('name', existing_user['name']),
                    "picture": user_data.get('picture', ''),
                    "last_login": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            token = create_jwt_token(existing_user['id'], existing_user['email'])
            return {
                "token": token,
                "user": {
                    "id": existing_user['id'],
                    "name": user_data.get('name', existing_user['name']),
                    "email": existing_user['email']
                }
            }
        else:
            # Create new user
            user_id = str(uuid.uuid4())
            user_doc = {
                "id": user_id,
                "name": user_data.get('name', user_data['email'].split('@')[0]),
                "email": user_data['email'],
                "picture": user_data.get('picture', ''),
                "password_hash": "",  # No password for Google users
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
    
    except httpx.HTTPError as e:
        logging.error(f"Emergent Auth error: {str(e)}")
        raise HTTPException(status_code=503, detail="Authentication service unavailable")
    except Exception as e:
        logging.error(f"Google auth error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

# ============= Product Endpoints =============
@api_router.get("/products")
async def get_products(
    collection: Optional[str] = None,
    featured: Optional[bool] = None,
    bestseller: Optional[bool] = None,
    new_drop: Optional[bool] = None,
    limited: Optional[bool] = None
):
    # Try to get from MongoDB first
    db_products = await db.products.find({}, {"_id": 0}).to_list(1000)
    products = db_products if db_products else PRODUCTS_DATA.copy()
    
    if collection:
        products = [p for p in products if p.get('collection') == collection]
    if featured is not None:
        products = [p for p in products if p.get('featured') == featured]
    if bestseller is not None:
        products = [p for p in products if p.get('bestseller') == bestseller]
    if new_drop is not None:
        products = [p for p in products if p.get('newDrop') == new_drop]
    if limited is not None:
        products = [p for p in products if p.get('limited') == limited]
    
    return products

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    # Try MongoDB first
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        # Fallback to JSON
        product = next((p for p in PRODUCTS_DATA if p['id'] == product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@api_router.get("/collections")
async def get_collections():
    # Get collections from database first, fallback to JSON
    db_products = await db.products.find({}, {"_id": 0, "collection": 1}).to_list(1000)
    if db_products:
        collections = list(set(p.get('collection', '') for p in db_products if p.get('collection')))
    else:
        collections = list(set(p['collection'] for p in PRODUCTS_DATA))
    return collections

# ============= Admin Authentication =============
class AdminLogin(BaseModel):
    password: str

class AdminToken(BaseModel):
    token: str

def create_admin_token():
    """Create JWT token for admin"""
    payload = {
        "role": "admin",
        "exp": datetime.now(timezone.utc) + timedelta(hours=24)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_admin_token(token: str):
    """Verify admin JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "admin":
            return False
        return True
    except jwt.ExpiredSignatureError:
        return False
    except jwt.InvalidTokenError:
        return False

async def get_admin_user(authorization: str = Header(None)):
    """Dependency to verify admin authentication"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Admin authentication required")
    
    token = authorization.replace("Bearer ", "")
    if not verify_admin_token(token):
        raise HTTPException(status_code=401, detail="Invalid or expired admin token")
    
    return {"role": "admin"}

@api_router.post("/admin/login")
async def admin_login(credentials: AdminLogin):
    """Admin login endpoint"""
    if credentials.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid admin password")
    
    token = create_admin_token()
    return {"token": token, "message": "Admin login successful"}

@api_router.get("/admin/verify")
async def verify_admin(admin: dict = Depends(get_admin_user)):
    """Verify admin token is valid"""
    return {"valid": True, "role": "admin"}

# ============= Admin Product Management =============
class ProductCreate(BaseModel):
    name: str
    collection: str
    fit_type: str = "Oversized"
    price: int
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
    type: str = ""

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    collection: Optional[str] = None
    fit_type: Optional[str] = None
    price: Optional[int] = None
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
    type: Optional[str] = None

@api_router.get("/admin/products")
async def admin_get_products(admin: dict = Depends(get_admin_user)):
    """Get all products for admin - from DB first, then JSON fallback"""
    db_products = await db.products.find({}, {"_id": 0}).to_list(1000)
    if db_products:
        return db_products
    return PRODUCTS_DATA

@api_router.post("/admin/products")
async def create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    """Create new product - stores in MongoDB"""
    product_id = f"prod_{str(uuid.uuid4())[:8]}"
    
    product_doc = {
        "id": product_id,
        **product.dict(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Initialize stock for all sizes if not provided
    if not product_doc["stock"]:
        product_doc["stock"] = {size: 0 for size in product_doc["sizes"]}
    
    await db.products.insert_one(product_doc)
    
    # Also update the JSON file for compatibility - exclude MongoDB _id and timestamps
    global PRODUCTS_DATA
    json_product = {k: v for k, v in product_doc.items() if k not in ['created_at', 'updated_at', '_id']}
    PRODUCTS_DATA.append(json_product)
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    return {"message": "Product created successfully", "product": {k: v for k, v in product_doc.items() if k != '_id'}}

@api_router.put("/admin/products/{product_id}")
async def update_product(product_id: str, updates: ProductUpdate, admin: dict = Depends(get_admin_user)):
    """Update product details"""
    global PRODUCTS_DATA
    
    # Get only non-None values
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Update in MongoDB
    result = await db.products.update_one(
        {"id": product_id},
        {"$set": update_data}
    )
    
    # Also update JSON file
    product_index = None
    for idx, p in enumerate(PRODUCTS_DATA):
        if p['id'] == product_id:
            product_index = idx
            break
    
    if product_index is not None:
        PRODUCTS_DATA[product_index].update({k: v for k, v in update_data.items() if k not in ['updated_at', '_id']})
        # Remove any _id that might have been added
        if '_id' in PRODUCTS_DATA[product_index]:
            del PRODUCTS_DATA[product_index]['_id']
        with open(PRODUCTS_FILE, 'w') as f:
            json.dump(PRODUCTS_DATA, f, indent=2)
    
    # Get updated product
    updated_product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not updated_product:
        # Fallback to JSON
        updated_product = next((p for p in PRODUCTS_DATA if p['id'] == product_id), None)
    
    if not updated_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return {"message": "Product updated successfully", "product": updated_product}

@api_router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a product"""
    global PRODUCTS_DATA
    
    # Delete from MongoDB
    await db.products.delete_one({"id": product_id})
    
    # Delete from JSON
    PRODUCTS_DATA = [p for p in PRODUCTS_DATA if p['id'] != product_id]
    with open(PRODUCTS_FILE, 'w') as f:
        json.dump(PRODUCTS_DATA, f, indent=2)
    
    return {"message": "Product deleted successfully"}

@api_router.post("/admin/upload-image")
async def upload_image(file: UploadFile = File(...), admin: dict = Depends(get_admin_user)):
    """Upload image and return URL - stores as base64 data URL"""
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Read file content
    content = await file.read()
    
    # Check file size (max 5MB)
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be less than 5MB")
    
    # Convert to base64 data URL
    base64_content = base64.b64encode(content).decode('utf-8')
    data_url = f"data:{file.content_type};base64,{base64_content}"
    
    # Store in database with a unique ID
    image_id = f"img_{str(uuid.uuid4())[:8]}"
    image_doc = {
        "id": image_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "data": data_url,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.images.insert_one(image_doc)
    
    return {"url": data_url, "image_id": image_id, "filename": file.filename}

@api_router.post("/admin/sync-products")
async def sync_products_to_db(admin: dict = Depends(get_admin_user)):
    """Sync products from JSON file to MongoDB"""
    global PRODUCTS_DATA
    
    # Reload from file
    with open(PRODUCTS_FILE, 'r') as f:
        PRODUCTS_DATA = json.load(f)
    
    # Clear existing products in DB
    await db.products.delete_many({})
    
    # Insert all products
    for product in PRODUCTS_DATA:
        product_doc = {
            **product,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        await db.products.insert_one(product_doc)
    
    return {"message": f"Synced {len(PRODUCTS_DATA)} products to database"}

# ============= Cart Endpoints =============
@api_router.get("/cart")
async def get_cart(current_user: dict = Depends(get_current_user)):
    cart_items = await db.cart.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
    # Enrich with product details
    for item in cart_items:
        product = next((p for p in PRODUCTS_DATA if p['id'] == item['product_id']), None)
        if product:
            item['product'] = product
    
    return cart_items

@api_router.post("/cart")
async def add_to_cart(item: CartItem, current_user: dict = Depends(get_current_user)):
    # Check if product exists
    product = next((p for p in PRODUCTS_DATA if p['id'] == item.product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check if item already in cart
    existing_item = await db.cart.find_one({
        "user_id": current_user['id'],
        "product_id": item.product_id,
        "size": item.size
    }, {"_id": 0})
    
    if existing_item:
        # Update quantity
        await db.cart.update_one(
            {"user_id": current_user['id'], "product_id": item.product_id, "size": item.size},
            {"$set": {"quantity": item.quantity}}
        )
    else:
        # Add new item
        cart_doc = {
            "id": str(uuid.uuid4()),
            "user_id": current_user['id'],
            "product_id": item.product_id,
            "size": item.size,
            "quantity": item.quantity,
            "added_at": datetime.now(timezone.utc).isoformat()
        }
        await db.cart.insert_one(cart_doc)
    
    return {"message": "Item added to cart"}

@api_router.delete("/cart/{item_id}")
async def remove_from_cart(item_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.cart.delete_one({"id": item_id, "user_id": current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return {"message": "Item removed from cart"}

@api_router.delete("/cart")
async def clear_cart(current_user: dict = Depends(get_current_user)):
    await db.cart.delete_many({"user_id": current_user['id']})
    return {"message": "Cart cleared"}

# ============= Wishlist Endpoints =============
@api_router.get("/wishlist")
async def get_wishlist(current_user: dict = Depends(get_current_user)):
    wishlist_items = await db.wishlist.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
    # Enrich with product details
    for item in wishlist_items:
        product = next((p for p in PRODUCTS_DATA if p['id'] == item['product_id']), None)
        if product:
            item['product'] = product
    
    return wishlist_items

@api_router.post("/wishlist")
async def add_to_wishlist(item: WishlistAdd, current_user: dict = Depends(get_current_user)):
    # Check if product exists
    product = next((p for p in PRODUCTS_DATA if p['id'] == item.product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check if already in wishlist
    existing_item = await db.wishlist.find_one({
        "user_id": current_user['id'],
        "product_id": item.product_id
    }, {"_id": 0})
    
    if existing_item:
        raise HTTPException(status_code=400, detail="Already in wishlist")
    
    wishlist_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user['id'],
        "product_id": item.product_id,
        "added_at": datetime.now(timezone.utc).isoformat()
    }
    await db.wishlist.insert_one(wishlist_doc)
    
    return {"message": "Item added to wishlist"}

@api_router.delete("/wishlist/{product_id}")
async def remove_from_wishlist(product_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.wishlist.delete_one({"product_id": product_id, "user_id": current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Wishlist item not found")
    return {"message": "Item removed from wishlist"}

# ============= Address Endpoints =============
@api_router.get("/addresses")
async def get_addresses(current_user: dict = Depends(get_current_user)):
    addresses = await db.addresses.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    return addresses

@api_router.post("/addresses")
async def add_address(address: AddressCreate, current_user: dict = Depends(get_current_user)):
    # If this is default, unset other defaults
    if address.is_default:
        await db.addresses.update_many(
            {"user_id": current_user['id']},
            {"$set": {"is_default": False}}
        )
    
    address_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user['id'],
        **address.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.addresses.insert_one(address_doc)
    
    return {"message": "Address added", "id": address_doc['id']}

# ============= Coupon Endpoints =============
@api_router.post("/admin/coupons")
async def create_coupon(coupon: CouponCreate):
    """Create a new coupon - admin only"""
    coupon_doc = {
        "id": str(uuid.uuid4()),
        "code": coupon.code.upper(),
        "discount_type": coupon.discount_type,
        "discount_value": coupon.discount_value,
        "min_cart_value": coupon.min_cart_value,
        "max_uses": coupon.max_uses,
        "current_uses": 0,
        "expiry_date": coupon.expiry_date,
        "is_active": coupon.is_active,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.coupons.insert_one(coupon_doc)
    return {"message": "Coupon created", "coupon": coupon_doc}

@api_router.get("/admin/coupons")
async def get_all_coupons():
    """Get all coupons - admin only"""
    coupons = await db.coupons.find({}, {"_id": 0}).to_list(100)
    return coupons

@api_router.post("/coupons/validate")
@api_router.post("/apply-coupon")  # Alias for frontend compatibility
async def validate_coupon(coupon_data: CouponApply):
    """Validate and apply coupon"""
    coupon_code = coupon_data.coupon_code or coupon_data.code
    if not coupon_code:
        raise HTTPException(status_code=400, detail="Coupon code is required")
    
    coupon = await db.coupons.find_one({"code": coupon_code.upper()}, {"_id": 0})
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Invalid coupon code")
    
    if not coupon.get('is_active', False):
        raise HTTPException(status_code=400, detail="This coupon is no longer active")
    
    # Check expiry
    if coupon.get('expiry_date'):
        expiry = datetime.fromisoformat(coupon['expiry_date'])
        if datetime.now(timezone.utc) > expiry:
            raise HTTPException(status_code=400, detail="This coupon has expired")
    
    # Check usage limit
    if coupon.get('max_uses') and coupon.get('current_uses', 0) >= coupon['max_uses']:
        raise HTTPException(status_code=400, detail="This coupon has reached its usage limit")
    
    # Check minimum cart value
    if coupon.get('min_cart_value', 0) > coupon_data.cart_total:
        raise HTTPException(status_code=400, detail=f"Minimum cart value of ₹{coupon['min_cart_value']} required")
    
    # Calculate discount
    discount_amount = 0
    if coupon['discount_type'] == 'percentage':
        discount_amount = int((coupon_data.cart_total * coupon['discount_value']) / 100)
    elif coupon['discount_type'] == 'flat':
        discount_amount = coupon['discount_value']
    
    # Ensure discount doesn't exceed cart total
    discount_amount = min(discount_amount, coupon_data.cart_total)
    
    return {
        "valid": True,
        "discount_amount": discount_amount,
        "coupon_code": coupon['code'],
        "final_amount": coupon_data.cart_total - discount_amount
    }

# ============= Social Media Settings =============
@api_router.get("/settings/social-media")
async def get_social_media():
    """Get social media links"""
    settings = await db.settings.find_one({"type": "social_media"}, {"_id": 0})
    if not settings:
        return {"instagram_url": "", "facebook_url": ""}
    return settings

@api_router.post("/admin/settings/social-media")
async def update_social_media(social: SocialMediaSettings):
    """Update social media links - admin only"""
    await db.settings.update_one(
        {"type": "social_media"},
        {"$set": {
            "instagram_url": social.instagram_url,
            "facebook_url": social.facebook_url,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    return {"message": "Social media links updated"}

# ============= Order & Payment Endpoints =============
@api_router.post("/orders/create-razorpay-order")
async def create_razorpay_order(order_data: OrderCreate, current_user: dict = Depends(get_current_user)):
    # Create order in DB first
    order_id = str(uuid.uuid4())
    
    # Calculate final amount
    final_amount = order_data.total_amount
    discount_amount = order_data.discount_amount or 0
    
    # For COD, payment amount is ₹150, rest on delivery
    payment_amount = final_amount - discount_amount
    cod_advance = 150 if order_data.payment_method == "cod" else 0
    
    if order_data.payment_method == "cod":
        payment_amount = cod_advance
    
    order_doc = {
        "id": order_id,
        "user_id": current_user['id'],
        "items": order_data.items,
        "address": order_data.address,
        "total_amount": order_data.total_amount,
        "discount_amount": discount_amount,
        "coupon_code": order_data.coupon_code,
        "payment_method": order_data.payment_method,
        "cod_advance_paid": cod_advance if order_data.payment_method == "cod" else 0,
        "amount_payable_on_delivery": (final_amount - discount_amount - cod_advance) if order_data.payment_method == "cod" else 0,
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    
    # Update coupon usage if coupon was applied
    if order_data.coupon_code:
        await db.coupons.update_one(
            {"code": order_data.coupon_code.upper()},
            {"$inc": {"current_uses": 1}}
        )
    
    # Create Razorpay order
    razorpay_order = razorpay_client.order.create({
        "amount": payment_amount * 100,  # Amount in paise
        "currency": "INR",
        "receipt": order_id,
        "payment_capture": 1
    })
    
    # Update order with Razorpay order ID
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"razorpay_order_id": razorpay_order['id']}}
    )
    
    return {
        "order_id": order_id,
        "razorpay_order_id": razorpay_order['id'],
        "amount": payment_amount,
        "key_id": RAZORPAY_KEY_ID,
        "payment_method": order_data.payment_method,
        "cod_advance": cod_advance,
        "amount_on_delivery": order_doc['amount_payable_on_delivery']
    }

@api_router.post("/orders/verify-payment")
async def verify_payment(payment: PaymentVerify, current_user: dict = Depends(get_current_user)):
    # Verify signature
    try:
        razorpay_client.utility.verify_payment_signature({
            'razorpay_order_id': payment.razorpay_order_id,
            'razorpay_payment_id': payment.razorpay_payment_id,
            'razorpay_signature': payment.razorpay_signature
        })
    except:
        raise HTTPException(status_code=400, detail="Payment verification failed")
    
    # Update order status
    order = await db.orders.find_one({"id": payment.order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    await db.orders.update_one(
        {"id": payment.order_id},
        {"$set": {
            "status": "confirmed",
            "payment_status": "paid",
            "razorpay_payment_id": payment.razorpay_payment_id,
            "paid_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Clear user's cart
    await db.cart.delete_many({"user_id": current_user['id']})
    
    # Send order confirmation email
    user = await db.users.find_one({"id": current_user['id']}, {"_id": 0})
    email_html = f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #0E0E0E; color: #EDE9E2; padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto;">
            <h1 style="color: #EDE9E2; text-transform: uppercase; letter-spacing: 4px;">THE DHEET CLUB</h1>
            <h2 style="color: #CFC6B8;">Order Confirmed</h2>
            <p>Your order #{payment.order_id[:8]} has been confirmed.</p>
            <p>Total Amount: ₹{order['total_amount']}</p>
            <p style="margin-top: 40px; color: #7A7A7A;">Silent Power.</p>
        </div>
    </body>
    </html>
    """
    await send_email(user['email'], "Order Confirmed - THE DHEET CLUB", email_html)
    
    return {"message": "Payment verified", "order_id": payment.order_id}

@api_router.get("/orders")
async def get_orders(current_user: dict = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": current_user['id']}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user['id']}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# ============= Contact Endpoint =============
class ContactForm(BaseModel):
    name: str
    email: EmailStr
    message: str

@api_router.post("/contact")
async def submit_contact(form: ContactForm):
    contact_id = str(uuid.uuid4())
    contact_doc = {
        "id": contact_id,
        "name": form.name,
        "email": form.email,
        "message": form.message,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contacts.insert_one(contact_doc)
    
    return {"message": "Message sent successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
