# THE DHEET CLUB - E-commerce Platform PRD

## Project Overview
Premium e-commerce website for a Gen-Z men's streetwear brand named "THE DHEET CLUB". The brand identity is minimal, premium, and confident with a strict color palette.

## Brand Guidelines
- **Color Palette:** DHEET BLACK (#0E0E0E), BONE WHITE (#EDE9E2), ASH GREY (#7A7A7A), SAND BEIGE (#CFC6B8)
- **Typography:** Syne (headings), Manrope (body)
- **Brand Philosophy:** "Silent Power"

## Tech Stack
- **Frontend:** React, Tailwind CSS, React Router
- **Backend:** FastAPI, MongoDB (motor)
- **Payments:** Razorpay (test mode)
- **Authentication:** JWT + Google OAuth (Emergent Auth)

---

## COMPREHENSIVE FEATURE STATUS

### 1️⃣ DELIVERY PARTNER INTEGRATION ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Multiple delivery partners | ✅ | Delhivery, BlueDart, DTDC pre-configured |
| Add/remove partners in Admin | ✅ | Settings → Delivery Partners |
| Select partner per order | ✅ | Order update modal |
| Tracking URL generation | ✅ | Auto-generates from partner URL + tracking # |
| API: GET /admin/delivery-partners | ✅ | Returns all partners |
| API: POST /admin/delivery-partners | ✅ | Add new partner |

### 2️⃣ ORDER TRACKING & DELIVERY DATE ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Public track order page | ✅ | /track and /track/:orderId |
| Tracking number visible | ✅ | Order confirmation, Dashboard, Track page |
| Courier name visible | ✅ | All order views |
| Expected delivery date | ✅ | Auto-calculated (7 days from order) |
| Track Order CTA | ✅ | Links to courier tracking page |
| Status timeline UI | ✅ | Placed → Confirmed → Shipped → Delivered |
| API: GET /track/:orderId | ✅ | Public tracking endpoint |

### 3️⃣ PRODUCT MANAGEMENT ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Unlimited products | ✅ | MongoDB-backed |
| Add single product | ✅ | Admin → Products → Add Product |
| Bulk add products | ✅ | API: POST /admin/products/bulk |
| Multiple image upload | ✅ | Up to 10MB per image |
| Edit product details | ✅ | Inline editing in product list |
| Stock per size | ✅ | S, M, L, XL, XXL + custom sizes |
| Low stock warning | ✅ | Dashboard alerts, yellow indicators |
| Product visibility toggle | ✅ | Live / Hidden / Out of Stock |
| Duplicate product | ✅ | One-click duplicate |
| API: Full CRUD | ✅ | GET/POST/PUT/DELETE |

### 4️⃣ CATEGORY MANAGEMENT ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Dynamic categories | ✅ | Not hard-coded |
| Add/edit/delete categories | ✅ | Admin → Inventory → Categories |
| Default sizes per category | ✅ | Configurable |
| Category display order | ✅ | Reorderable |
| Enable/disable categories | ✅ | Active toggle |
| Categories auto-update frontend | ✅ | Real-time from API |
| Shop page categories | ✅ | Oversized, Regular, Typography |

### 5️⃣ COLLECTIONS MANAGEMENT ✅
| Feature | Status | Notes |
|---------|--------|-------|
| New Drops collection | ✅ | Auto: new_arrival flag |
| Best Sellers collection | ✅ | Auto: bestseller flag |
| Limited Edition collection | ✅ | Auto: limited flag |
| Manual collections | ✅ | Admin can create |
| Collection enable/disable | ✅ | Active toggle |

### 6️⃣ SIZE MANAGEMENT ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Add custom sizes | ✅ | XS, S, M, L, XL, XXL, 3XL, etc. |
| Edit size labels | ✅ | "Small", "Extra Large", etc. |
| Size display order | ✅ | Configurable |
| Size measurements | ✅ | Chest, Length in inches |
| Enable/disable sizes | ✅ | Active toggle |

### 7️⃣ SOCIAL MEDIA INTEGRATION ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Admin-editable social links | ✅ | Settings → Brand |
| Instagram | ✅ | |
| Facebook | ✅ | |
| Twitter | ✅ | |
| YouTube | ✅ | |
| Dynamic footer icons | ✅ | Auto-renders from settings |
| Contact page social links | ✅ | Shows WhatsApp button |

### 8️⃣ CONTACT DETAILS MANAGEMENT ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Multiple phone numbers | ✅ | With labels (Orders, Support) |
| Multiple emails | ✅ | With labels |
| WhatsApp numbers | ✅ | With chat button |
| Visibility toggle per contact | ✅ | Show/hide on website |
| Business hours | ✅ | Editable |
| Footer contact display | ✅ | Dynamic from backend |
| Contact page display | ✅ | Dynamic from backend |

### 9️⃣ ADDRESS MANAGEMENT ✅
| Feature | Status | Notes |
|---------|--------|-------|
| Brand address | ✅ | Registered office |
| Warehouse address | ✅ | For internal use |
| Return address | ✅ | Shown to customers |
| Visibility toggle | ✅ | Per address |
| Full address fields | ✅ | Line 1, 2, City, State, Pincode, Country |

### 🔟 COUPON MANAGEMENT ✅ (FULLY IMPLEMENTED - Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Percentage discounts | ✅ | e.g., DHEET10 = 10% off |
| Flat discounts | ✅ | e.g., FLAT100 = ₹100 off |
| Maximum discount cap | ✅ | For percentage coupons |
| Minimum cart value | ✅ | Configurable |
| Usage limits (total) | ✅ | Max total uses |
| Usage limits (per user) | ✅ | Max uses per customer |
| Validity period | ✅ | Start/end date & time |
| First order only | ✅ | Toggle restriction |
| Enable/disable coupons | ✅ | Active toggle |
| Admin CRUD | ✅ | Full create/edit/delete |
| Filter by status | ✅ | All, Active, Scheduled, Expired, Disabled, Exhausted |
| Usage analytics | ✅ | Total uses, total discount given |
| Cart coupon application | ✅ | Real-time discount calculation |
| Case-insensitive codes | ✅ | AUTO-UPPERCASE |
| Auto-generate codes | ✅ | Random code generation |

---

## Admin Panel Features Summary

### Tabs Overview
1. **Dashboard** - Stats, low stock alerts, recent orders
2. **Products** - Full CRUD, images, stock, filters
3. **Orders** - Order list, status updates, tracking
4. **Returns** - Return requests, approve/reject, stock restore
5. **Coupons** - Full coupon management with analytics
6. **Settings** - Brand, Store, Contact, Addresses

### Mobile-First
- Bottom navigation on mobile
- Responsive layouts
- Touch-friendly controls

---

## Customer-Facing Features

### Pages
- **Home** - Hero, Featured, Bestsellers (Header overlap fixed Jan 18, 2026)
- **Shop** - Category filters, product grid
- **Product Detail** - Images, sizes, add to cart
- **Cart** - Coupon application, quantity controls
- **Checkout** - Address, COD/Online payment
- **Order Confirmation** - Tracking info, expected delivery
- **Track Order** - Public tracking page
- **Dashboard** - Order history with tracking
- **Contact** - Dynamic contact details
- **About** - Brand logo and philosophy (Logo verified Jan 18, 2026)
- **Policies** - Static pages

---

## API Endpoints

### Public
- `GET /api/products` - All products
- `GET /api/products/{id}` - Single product
- `GET /api/categories` - Active categories
- `GET /api/track/{order_id}` - Public tracking
- `GET /api/brand-info` - Visible contact details & social links
- `POST /api/apply-coupon` - Validate and apply coupon

### Authentication
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/google/session`
- `GET /api/auth/me`

### Admin (Protected)
- Dashboard: `GET /admin/dashboard`
- Products: Full CRUD + `POST /admin/products/bulk`
- Categories: Full CRUD
- Collections: Full CRUD
- Sizes: Full CRUD
- Orders: GET + PUT (status/tracking)
- Returns: GET + PUT (approve/reject)
- Coupons: Full CRUD + `GET /admin/coupons/{id}/analytics`
- Delivery Partners: Full CRUD
- Brand Settings: GET + PUT
- Store Settings: GET + PUT

---

## Admin Credentials
- **URL:** `/admin`
- **Password:** `Mayuronkarstore@9`

---

## Testing
- **Test Reports:** `/app/test_reports/iteration_6.json`
- **Backend Tests:** 20/20 passing (Coupon system)
- **Previous Tests:** 30/30 passing (Admin Panel V2)
- **UI Verified:** All tabs functional

---

## Last Updated
January 18, 2026

## Change Log
- **Jan 18, 2026 (UI Fixes & Coupon System Completion):**
  - Fixed Home page header overlap on desktop (pt-16 md:pt-20 padding)
  - Verified About page logo displays correctly (filter: none)
  - Completed Coupon Management System:
    - Admin CRUD with all fields (limits, dates, restrictions)
    - Filter by status (All, Active, Scheduled, Expired, Disabled, Exhausted)
    - Cart coupon application with real-time discount
    - 20/20 backend tests passing
  - Created comprehensive test suite `/app/tests/test_coupon_system.py`

- **Jan 17, 2026 (Audit & Enhancement):**
  - Added public Track Order page (/track, /track/:orderId)
  - Enhanced Order Confirmation with tracking info
  - Enhanced Dashboard with tracking display
  - Made Footer dynamic (fetches from backend)
  - Made Contact page dynamic (fetches from backend)
  - Added expected delivery date calculation
  - Added bulk product upload API
  - Comprehensive audit completed
  - All 10 requirements verified ✅

- **Jan 17, 2026 (Admin Panel V3):**
  - Built comprehensive dark-themed Admin Panel
  - Dashboard, Products, Orders, Returns, Inventory, Settings tabs
  - Size management system
  - Collection management (auto + manual)
  - Brand settings with social links
  - Contact details with visibility toggle
  - Multiple address management
  - Coupon management

---

## Upcoming Tasks (P1)
- Full SEO Implementation across all pages
- Delivery Partner API Integration (connect to actual courier APIs)
- Order Tracking Notifications (Email/WhatsApp)

## Future Tasks (P2)
- Admin Dashboard low-stock notifications UI
- Refactoring: Break down `server.py` (~1700 lines) into modular routers
- Refactoring: Break down `AdminPanel.js` into smaller tab components

---

## Project Health
- **Working:** All core e-commerce features functional
- **Mocked:** Razorpay uses test credentials, Delivery partner tracking is generic (not connected to live APIs)

## 3rd Party Integrations
- **Razorpay:** Payment processing (test mode)
- **Google Auth (Emergent-managed):** Social login
- **Resend:** Email service (configured but not extensively used)
