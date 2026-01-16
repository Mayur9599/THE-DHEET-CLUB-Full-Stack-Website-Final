# THE DHEET CLUB - E-commerce Platform PRD

## Project Overview
Premium e-commerce website for a Gen-Z men's streetwear brand named "THE DHEET CLUB". The brand identity is minimal, premium, and confident with a strict color palette.

## Brand Guidelines
- **Color Palette:**
  - DHEET BLACK: #0E0E0E
  - BONE WHITE: #EDE9E2
  - ASH GREY: #7A7A7A
  - SAND BEIGE: #CFC6B8
- **Typography:** Syne (headings), Manrope (body)
- **Brand Philosophy:** "Silent Power" - for those who move in silence and stand their ground
- **Logo:** Gorilla head icon (updated Jan 16, 2026 - latest version)

## Tech Stack
- **Frontend:** React, Tailwind CSS, React Router
- **Backend:** FastAPI, MongoDB (motor)
- **Payments:** Razorpay (test mode)
- **Email:** Resend API
- **Authentication:** JWT + Google OAuth (Emergent Auth)

## Core Features

### ✅ Implemented Features

#### 1. Homepage
- Hero section with dark theme for visual impact
- Featured products section (3 products)
- Bestsellers section (3 products)
- Brand philosophy section
- SEO content with internal links

#### 2. Shop Page
- Collection-based structure (All, Oversized, Regular Fit, Typography)
- Filters: Fit type, Size, Price range, Availability
- Product cards with hover effects
- **Wishlist heart icons** on each product card

#### 3. Product Detail Page
- Multiple product images with thumbnails
- Size selection with stock availability
- Quantity selector
- Add to Cart / Add to Wishlist

#### 4. User Authentication
- Email/password registration and login
- JWT-based authentication
- **Google OAuth via Emergent Auth** ✅
- User dashboard with order history

#### 5. Cart & Checkout
- Add/remove items from cart
- **Coupon system** with discount codes (DHEET10, FLAT100)
- **COD (Cash on Delivery)** with ₹150 confirmation fee
- Online payment via Razorpay
- Address management
- Order confirmation page

#### 6. Wishlist
- Add/remove products from wishlist
- Dedicated wishlist page
- Heart icons on Shop page

#### 7. Admin Panel (Enhanced) ✅ NEW
- **Password-protected** (password: `dheet2024admin`)
- **Add new products** with all details:
  - Name, Price, Description
  - Collection & Fit Type
  - Fabric, Care Instructions
  - Featured/Bestseller/Limited flags
- **Direct image upload** (up to 5MB per image)
- **Stock management** per size (S, M, L, XL, XXL)
- **Edit existing products** - all fields editable
- **Delete products**
- Products stored in MongoDB + JSON file for redundancy
- Logout functionality

#### 8. Policy Pages
- Privacy, Terms, Shipping, Return, Cancellation

### 🗓️ Pending Tasks (P1)

1. **Mobile-First Responsiveness Pass** - Full review of all pages
2. **Full SEO Implementation** - Meta tags, structured data
3. **Delivery Partner System** - Admin UI for courier management
4. **Order Tracking** - Customer-facing tracking page

## API Endpoints

### Products
- `GET /api/products` - All products (from MongoDB or JSON fallback)
- `GET /api/products/{id}` - Single product
- `GET /api/collections` - Collection list

### Admin (Password Protected)
- `POST /api/admin/login` - Admin login (returns JWT)
- `GET /api/admin/verify` - Verify admin token
- `GET /api/admin/products` - Get all products (admin view)
- `POST /api/admin/products` - Create new product
- `PUT /api/admin/products/{id}` - Update product
- `DELETE /api/admin/products/{id}` - Delete product
- `POST /api/admin/upload-image` - Upload image (returns base64 URL)
- `POST /api/admin/sync-products` - Sync JSON to MongoDB

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/google/session` - Google OAuth via Emergent Auth

### Cart & Wishlist
- `POST /api/cart` / `GET /api/cart` / `DELETE /api/cart/{id}`
- `POST /api/wishlist` / `GET /api/wishlist` / `DELETE /api/wishlist/{id}`

### Coupons
- `POST /api/apply-coupon` - Validate and apply coupon

### Orders
- `POST /api/orders/create-razorpay-order` - Create order
- `POST /api/orders/verify-payment` - Verify payment

## Admin Credentials
- **Password:** `dheet2024admin`
- **Access URL:** `/admin`

## Available Coupons
- **DHEET10** - 10% off (min ₹500)
- **FLAT100** - ₹100 off (min ₹1000)

## Testing
- **Test Files:** 
  - `/app/tests/test_streetwear_api.py`
  - `/app/tests/test_new_features.py`
  - `/app/tests/test_admin_panel.py`
- **Test Report:** `/app/test_reports/iteration_4.json`
- **Results:** 17/17 backend tests passing

## Files Structure
```
/app
├── backend/
│   ├── server.py          # FastAPI application
│   ├── data/products.json # Product data (synced with MongoDB)
│   └── .env               # Environment variables (includes ADMIN_PASSWORD)
├── frontend/
│   ├── src/
│   │   ├── components/    # Header, Footer
│   │   ├── context/       # AuthContext, CartContext
│   │   ├── pages/         # All page components
│   │   │   └── AdminPanel.js  # Enhanced admin with CRUD
│   │   └── App.js         # Router setup
│   └── public/
│       └── index.html     # Favicon and meta tags
└── tests/
    ├── test_streetwear_api.py
    ├── test_new_features.py
    └── test_admin_panel.py
```

## Last Updated
January 16, 2026

## Change Log
- **Jan 16, 2026 (Session 3):**
  - Updated website icon to latest gorilla head image
  - Built enhanced Admin Panel with:
    - Password protection
    - Full product CRUD (add/edit/delete)
    - Direct image upload
    - Stock management per size
  - Fixed MongoDB ObjectId serialization bug
  - All 17 backend tests passing

- **Jan 16, 2026 (Session 2):**
  - Updated website icon to gorilla head logo
  - Implemented coupon frontend on Cart and Checkout
  - Implemented COD payment method
  - Added wishlist heart icons on Shop page
  - Integrated Google OAuth via Emergent Auth

- **Jan 16, 2026 (Session 1):**
  - Light theme conversion completed
  - Shop page product display fixed
  - Full testing completed
