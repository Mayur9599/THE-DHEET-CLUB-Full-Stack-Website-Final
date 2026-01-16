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
- **Logo:** Gorilla head icon (updated Jan 16, 2026)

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
- Add to cart from wishlist
- **Heart icons on Shop page**

#### 7. Admin Panel (Basic)
- Product stock management
- Price updates
- Collection assignment

#### 8. Policy Pages
- Privacy, Terms, Shipping, Return, Cancellation

### 🗓️ Pending Tasks (P1)

1. **Mobile-First Responsiveness Pass** - Full review of all pages
2. **Delivery Partner System** - Admin UI for courier management
3. **Order Tracking** - Customer-facing tracking page
4. **Full SEO Implementation** - Meta tags, structured data

## API Endpoints

### Products
- `GET /api/products` - All products
- `GET /api/products/{id}` - Single product
- `GET /api/collections` - Collection list

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Current user info
- `POST /api/auth/google/session` - Google OAuth via Emergent Auth

### Cart & Wishlist
- `POST /api/cart` - Add to cart
- `GET /api/cart` - Get cart
- `DELETE /api/cart/{id}` - Remove item
- `POST /api/wishlist` - Add to wishlist
- `GET /api/wishlist` - Get wishlist
- `DELETE /api/wishlist/{id}` - Remove item

### Coupons
- `POST /api/apply-coupon` - Validate and apply coupon
- `POST /api/coupons/validate` - Same as above (alias)

### Orders
- `POST /api/orders/create-razorpay-order` - Create order (supports COD)
- `POST /api/orders/verify-payment` - Verify payment
- `GET /api/orders` - User orders

## Available Coupons
- **DHEET10** - 10% off (min ₹500)
- **FLAT100** - ₹100 off (min ₹1000)

## Payment Methods
1. **Online Payment** - Full amount via Razorpay (UPI, Cards, Net Banking)
2. **Cash on Delivery** - ₹150 online confirmation + balance on delivery (no order limit)

## Testing
- **Backend Tests:** `/app/tests/test_streetwear_api.py`, `/app/tests/test_new_features.py`
- **Test Reports:** `/app/test_reports/iteration_3.json`

## Files Structure
```
/app
├── backend/
│   ├── server.py          # FastAPI application
│   ├── data/products.json # Product data (6 products)
│   └── .env               # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/    # Header, Footer
│   │   ├── context/       # AuthContext, CartContext
│   │   ├── pages/         # All page components
│   │   └── App.js         # Router setup
│   └── public/
│       └── index.html     # Favicon and meta tags
└── tests/
    ├── test_streetwear_api.py
    └── test_new_features.py
```

## Last Updated
January 16, 2026

## Change Log
- **Jan 16, 2026 (Session 2):**
  - Updated website icon to new gorilla head logo
  - Implemented coupon frontend on Cart and Checkout pages
  - Implemented COD payment method with ₹150 pre-payment
  - Added wishlist heart icons on Shop page product cards
  - Integrated Google OAuth via Emergent Auth
  - Fixed coupon endpoint mismatch bug
  - Created test coupons (DHEET10, FLAT100)

- **Jan 16, 2026 (Session 1):**
  - Light theme conversion completed
  - Shop page product display fixed
  - Backend import error fixed
  - Full testing completed
