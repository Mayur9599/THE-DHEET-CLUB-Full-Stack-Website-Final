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
- **Logo:** Gorilla head icon (latest version)

## Tech Stack
- **Frontend:** React, Tailwind CSS, React Router
- **Backend:** FastAPI, MongoDB (motor)
- **Payments:** Razorpay (test mode)
- **Email:** Resend API
- **Authentication:** JWT + Google OAuth (Emergent Auth)

## Core Features

### ✅ Implemented Features

#### 1. Homepage (Mobile-Optimized)
- Hero section with dark theme
- Featured products (3 products)
- Bestsellers (3 products)
- Brand philosophy section
- SEO content
- **Responsive:** Full-width buttons, scaled typography

#### 2. Shop Page (Mobile-Optimized)
- Collection-based structure
- **2-column grid on mobile**
- **Horizontal scrolling collection tabs**
- **Full-width filter button with slide-out panel**
- Wishlist heart icons on cards
- Image hover effects

#### 3. Product Detail (Mobile-Optimized)
- **Image carousel with arrows and dots**
- Size selection grid
- Quantity selector
- Add to Cart / Wishlist
- **Collapsible product info**

#### 4. User Authentication
- Email/password registration and login
- JWT-based authentication
- **Google OAuth via Emergent Auth**
- User dashboard

#### 5. Cart & Checkout (Mobile-Optimized)
- **Coupon system** (DHEET10, FLAT100)
- **COD with ₹150 confirmation fee**
- Online payment via Razorpay
- Address management

#### 6. Admin Panel ✅
- **Password-protected** (password: `dheet2024admin`)
- Add/Edit/Delete products
- Direct image upload
- Stock management per size

#### 7. Mobile-First Responsiveness ✅ NEW
- **All pages optimized for 390px+ screens**
- Touch-friendly tap targets
- Horizontal scroll collections
- Slide-out filter panel
- Image carousels with navigation
- Full-width CTAs on mobile

### 🗓️ Pending Tasks (P1-P2)

1. **Full SEO Implementation** - Meta tags, structured data
2. **Delivery Partner System** - Admin UI for courier management
3. **Order Tracking** - Customer-facing tracking page

## Mobile Breakpoints
- **Mobile:** < 640px (sm)
- **Tablet:** 640px - 1024px (md/lg)
- **Desktop:** > 1024px

## API Endpoints

### Products
- `GET /api/products` - All products
- `GET /api/products/{id}` - Single product

### Admin (Password Protected)
- `POST /api/admin/login` - Admin login
- `GET /api/admin/products` - Get all products
- `POST /api/admin/products` - Create product
- `PUT /api/admin/products/{id}` - Update product
- `DELETE /api/admin/products/{id}` - Delete product
- `POST /api/admin/upload-image` - Upload image

### Authentication
- `POST /api/auth/register` - Registration
- `POST /api/auth/login` - Login
- `POST /api/auth/google/session` - Google OAuth

### Coupons
- `POST /api/apply-coupon` - Validate coupon

### Orders
- `POST /api/orders/create-razorpay-order` - Create order
- `POST /api/orders/verify-payment` - Verify payment

## Admin Credentials
- **URL:** `/admin`
- **Password:** `Mayuronkarstore@9`

## Available Coupons
- **DHEET10** - 10% off (min ₹500)
- **FLAT100** - ₹100 off (min ₹1000)

## Testing
- **Test Reports:** `/app/test_reports/iteration_4.json`
- **Results:** 17/17 backend tests passing
- **Mobile Testing:** Verified on 390px viewport

## Last Updated
January 16, 2026

## Change Log
- **Jan 16, 2026 (Session 4):**
  - Completed mobile-first responsiveness pass
  - Updated Home, Shop, Product, Cart, Auth pages
  - Added image carousel with navigation arrows
  - Implemented slide-out filter panel on mobile
  - 2-column product grid on mobile
  - Horizontal scrolling collection tabs
  - Touch-friendly tap targets
  - CSS utilities for scrollbar hiding, line clamping

- **Jan 16, 2026 (Session 3):**
  - Updated website icon
  - Built enhanced Admin Panel with CRUD
  - Password protection for admin

- **Jan 16, 2026 (Session 2):**
  - Coupon frontend, COD payment
  - Wishlist hearts, Google OAuth

- **Jan 16, 2026 (Session 1):**
  - Light theme conversion
  - Shop page fix
