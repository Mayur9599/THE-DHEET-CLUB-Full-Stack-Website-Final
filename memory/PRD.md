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

## Tech Stack
- **Frontend:** React, Tailwind CSS, React Router
- **Backend:** FastAPI, MongoDB (motor)
- **Payments:** Razorpay (test mode)
- **Email:** Resend API

## Core Features

### ✅ Implemented Features

#### 1. Homepage
- Hero section with dark theme for visual impact
- Featured products section (3 products)
- Bestsellers section (3 products)
- Brand philosophy section
- SEO content with internal links

#### 2. Shop Page
- Collection-based structure:
  - All T-Shirts
  - Oversized T-Shirts
  - Regular Fit T-Shirts
  - Typography T-Shirts
- Filters: Fit type, Size, Price range, Availability
- Product cards with hover effects

#### 3. Product Detail Page
- Multiple product images with thumbnails
- Size selection with stock availability
- Quantity selector
- Add to Cart / Add to Wishlist
- Product info: Fabric, Fit, Philosophy, Care

#### 4. User Authentication
- Email/password registration and login
- JWT-based authentication
- User dashboard with order history
- **Google OAuth: DISABLED (needs configuration)**

#### 5. Cart & Checkout
- Add/remove items from cart
- Cart total calculation
- Address management
- Razorpay payment integration (test mode)
- Order confirmation page

#### 6. Wishlist
- Add/remove products from wishlist
- Dedicated wishlist page
- Add to cart from wishlist

#### 7. Admin Panel (Basic)
- Product stock management
- Price updates
- Collection assignment
- Image URL management

#### 8. Policy Pages
- Privacy Policy
- Terms & Conditions
- Shipping Policy
- Return & Refund Policy
- Cancellation Policy

#### 9. Contact Page
- Contact form submission

### 🚧 Pending Features (P1)

#### 1. Google OAuth Integration
- Currently disabled (returns 503)
- Needs proper Emergent Auth configuration

#### 2. Coupon System Frontend
- Backend endpoints ready
- Frontend needs coupon input on Cart/Checkout

#### 3. COD (Cash on Delivery) Frontend
- Backend supports COD with ₹150 pre-payment
- Frontend needs payment method selection

#### 4. Wishlist Heart Icons on Product Cards
- Backend ready
- Frontend needs heart icons on Shop/Product pages

### 🗓️ Future Tasks (P2)

1. **Mobile-First Responsiveness Pass** - Full review of all pages
2. **Delivery Partner System** - Admin UI for courier management
3. **Order Tracking** - Customer-facing tracking page
4. **SMS Notifications** - Order status updates
5. **Full SEO Implementation** - Meta tags, structured data
6. **Admin Social Media Links** - Editable footer links

## API Endpoints

### Products
- `GET /api/products` - All products
- `GET /api/products?featured=true` - Featured products
- `GET /api/products?bestseller=true` - Bestsellers
- `GET /api/products/{id}` - Single product
- `GET /api/collections` - Collection list

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Current user info
- `GET /api/auth/google/url` - **DISABLED**

### Cart
- `POST /api/cart` - Add to cart
- `GET /api/cart` - Get cart
- `DELETE /api/cart/{id}` - Remove item
- `DELETE /api/cart` - Clear cart

### Wishlist
- `POST /api/wishlist` - Add to wishlist
- `GET /api/wishlist` - Get wishlist
- `DELETE /api/wishlist/{id}` - Remove item

### Orders
- `POST /api/orders/create-razorpay-order` - Create order
- `POST /api/orders/verify-payment` - Verify payment
- `GET /api/orders` - User orders
- `GET /api/orders/{id}` - Order details

### Admin
- `PUT /api/admin/products/{id}` - Update product

## Data Models

### Product
```json
{
  "id": "prod_001",
  "name": "SILENT POWER TEE",
  "collection": "Oversized T-Shirts",
  "fit_type": "Oversized",
  "price": 1499,
  "sizes": ["S", "M", "L", "XL", "XXL"],
  "stock": {"S": 15, "M": 20, "L": 25},
  "images": ["url1", "url2"],
  "featured": true,
  "bestseller": false
}
```

### User
```json
{
  "id": "uuid",
  "name": "User Name",
  "email": "user@example.com",
  "password_hash": "bcrypt_hash",
  "created_at": "ISO timestamp"
}
```

## Testing
- **Backend Tests:** 23/23 passing (pytest)
- **Test File:** `/app/tests/test_streetwear_api.py`
- **Test Report:** `/app/test_reports/iteration_2.json`

## Files Structure
```
/app
├── backend/
│   ├── server.py          # FastAPI application
│   ├── data/products.json # Product data
│   └── .env               # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/    # Header, Footer
│   │   ├── context/       # AuthContext, CartContext
│   │   ├── pages/         # All page components
│   │   └── App.js         # Router setup
│   ├── tailwind.config.js # Theme configuration
│   └── .env               # Frontend environment
└── tests/
    └── test_streetwear_api.py
```

## Known Issues & Notes
1. **Google OAuth disabled** - needs configuration
2. **Razorpay in test mode** - needs production keys
3. **Products from JSON file** - not database-persisted admin changes
4. **Email not fully configured** - Resend API needs valid key

## Last Updated
January 16, 2026

## Change Log
- Light theme conversion completed
- Shop page product display fixed
- Backend import error fixed (emergentintegrations.auth_v2 removed)
- Google OAuth temporarily disabled
- Full testing completed (23/23 tests passing)
