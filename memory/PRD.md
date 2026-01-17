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

#### 6. Admin Panel V2 ✅ NEW (Dark Theme)
- **Password-protected** (password: `Mayuronkarstore@9`)
- **Dark theme** (bg-dheet-black, text-bone-white)
- **No header/footer from main site**
- **4 Tabs:** Dashboard, Products, Orders, Returns
- **Mobile bottom navigation**

##### Dashboard Tab
- Stats overview: Products, Stock, Orders, Revenue
- Out-of-stock and pending order alerts
- Recent orders list with status badges

##### Products Tab
- Full CRUD for products
- Image upload (direct)
- SKU, description, fabric, fit details
- Category dropdown (synced with Categories)
- Status: Live / Hidden / Out of Stock
- Stock management per size (S, M, L, XL, XXL)
- Featured / Bestseller / Limited flags
- Duplicate product feature
- Search and filter by category/status

##### Orders Tab
- View all orders with status badges
- Search by order ID, customer name, phone
- Filter by status (Pending, Confirmed, Shipped, Delivered, Cancelled)
- Update order status with tracking info (courier, tracking number)

##### Returns Tab
- View return requests
- Filter by status (Requested, Approved, Rejected, Refunded)
- Approve / Reject / Mark as Refunded actions

##### Category Management
- Add, edit, delete categories
- Category slug auto-generation
- Description support

#### 7. Mobile-First Responsiveness ✅
- **All pages optimized for 390px+ screens**
- Touch-friendly tap targets
- Horizontal scroll collections
- Slide-out filter panel
- Image carousels with navigation
- Full-width CTAs on mobile

#### 8. Footer ✅
- Light theme with brand logo
- **"Silent Power" tagline centered below logo** (both mobile & desktop)
- Shop, About, Legal sections
- Copyright notice

### 🗓️ Pending Tasks (P1-P2)

1. **Full SEO Implementation** - Meta tags, structured data, Open Graph tags
2. **Delivery Partner System** - Admin UI for courier management (backend ready)
3. **Order Tracking Page** - Customer-facing tracking with courier link
4. **Admin Social Media Links** - Frontend UI for managing social links

## Mobile Breakpoints
- **Mobile:** < 640px (sm)
- **Tablet:** 640px - 1024px (md/lg)
- **Desktop:** > 1024px

## API Endpoints

### Public
- `GET /api/products` - All products (excludes hidden)
- `GET /api/products/{id}` - Single product
- `GET /api/categories` - Public active categories
- `GET /api/track/{order_id}` - Track order status

### Authentication
- `POST /api/auth/register` - Registration
- `POST /api/auth/login` - Login
- `POST /api/auth/google/session` - Google OAuth
- `GET /api/auth/me` - Current user

### Admin (Protected)
- `POST /api/admin/login` - Admin login
- `GET /api/admin/verify` - Verify admin token
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/products` - Get products (with search, category, status, stock filters)
- `POST /api/admin/products` - Create product
- `PUT /api/admin/products/{id}` - Update product
- `DELETE /api/admin/products/{id}` - Delete product
- `POST /api/admin/products/{id}/duplicate` - Duplicate product
- `POST /api/admin/upload-image` - Upload image
- `GET /api/admin/categories` - Get categories
- `POST /api/admin/categories` - Create category
- `PUT /api/admin/categories/{id}` - Update category
- `DELETE /api/admin/categories/{id}` - Delete category
- `GET /api/admin/orders` - Get orders (with search, status filters)
- `PUT /api/admin/orders/{id}` - Update order status/tracking
- `GET /api/admin/returns` - Get return requests (with status filter)
- `PUT /api/admin/returns/{id}` - Update return status
- `GET /api/admin/delivery-partners` - Get delivery partners
- `POST /api/admin/delivery-partners` - Add delivery partner
- `GET /api/admin/settings` - Get store settings
- `PUT /api/admin/settings` - Update store settings

### User Cart & Orders
- `GET /api/cart` - Get cart
- `POST /api/cart` - Add to cart
- `DELETE /api/cart/{id}` - Remove from cart
- `GET /api/wishlist` - Get wishlist
- `POST /api/wishlist` - Add to wishlist
- `DELETE /api/wishlist/{id}` - Remove from wishlist
- `POST /api/orders/create-razorpay-order` - Create order
- `POST /api/orders/verify-payment` - Verify payment
- `GET /api/orders` - User orders
- `POST /api/returns` - Create return request
- `POST /api/apply-coupon` - Validate coupon

## Admin Credentials
- **URL:** `/admin`
- **Password:** `Mayuronkarstore@9`

## Available Coupons
- **DHEET10** - 10% off (min ₹500)
- **FLAT100** - ₹100 off (min ₹1000)

## Testing
- **Test Reports:** `/app/test_reports/iteration_5.json`
- **Backend Results:** 30/30 tests passing
- **Frontend Results:** All UI tests passing
- **Mobile Testing:** Verified on 390px viewport

## Last Updated
January 17, 2026

## Change Log
- **Jan 17, 2026 (Session 5):**
  - Built comprehensive dark-themed Admin Panel V2
  - Dashboard with stats (products, stock, orders, revenue)
  - Products tab with full CRUD, SKU, descriptions, status
  - Orders tab with status updates and tracking
  - Returns tab with approve/reject functionality
  - Category management modal
  - Mobile bottom navigation for admin
  - Excluded header/footer from admin route
  - Fixed footer tagline "Silent Power" centered below logo
  - 30 new backend tests added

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
