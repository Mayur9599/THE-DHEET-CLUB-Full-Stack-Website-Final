# THE DHEET CLUB - E-Commerce Platform PRD

## Original Problem Statement
Build and enhance a full-stack e-commerce platform for THE DHEET CLUB, a men's streetwear brand. The platform follows a multi-phase enhancement plan to transform it into a fully CMS-driven, scalable e-commerce solution.

## User Personas
1. **Customers** - Browse products, add to cart, checkout, track orders
2. **Admin** - Manage products, orders, CMS content, analytics

## Tech Stack
- **Frontend:** React, Tailwind CSS, react-helmet-async
- **Backend:** FastAPI, Motor (async MongoDB)
- **Database:** MongoDB
- **Auth:** JWT, Emergent-managed Google OAuth
- **Payments:** Razorpay (test mode)
- **Email:** Resend (requires user API key)
- **Background Jobs:** APScheduler

---

## Phase Completion Status

### ✅ Phase 1: Shiprocket Removal (COMPLETE)
- Removed all Shiprocket code, APIs, UI, and dependencies
- Cleaned up backend routes and frontend components

### ✅ Phase 2: Courier-Agnostic Delivery System (COMPLETE)
- Implemented manual delivery partner management in admin panel
- Added delivery settings with partner name, tracking URL pattern, estimated days
- Public pincode serviceability check endpoint

### ✅ Phase 3: Full CMS & Content Control (COMPLETE - Jan 19, 2026)
- **CMS Pages:** Full CRUD for static pages (Our Story, Privacy, Terms, Shipping, Returns)
  - Admin endpoints: `/api/admin/cms/pages` (GET, POST), `/api/admin/cms/pages/{id}` (GET, PUT, DELETE)
  - Public endpoints: `/api/pages` (list), `/api/pages/{slug}` (single page)
  - Frontend: `/page/{slug}` route renders CMS content dynamically
  - Footer dynamically loads pages with `show_in_footer: true`

- **Homepage Banners:** Carousel system for hero banners
  - Admin endpoints: `/api/admin/banners` CRUD
  - Public endpoint: `/api/banners` (active banners)
  - Homepage auto-rotates banners with navigation controls

- **Sale Settings:** Global sale system
  - Admin endpoint: `/api/admin/sale-settings` (GET, PUT)
  - Public endpoint: `/api/sale-info`
  - Supports percentage/fixed discounts, sale badges

- **Hero SEO:** Homepage hero text management
  - Admin endpoint: `/api/admin/hero-seo` (GET, PUT)
  - Public endpoint: `/api/hero-content`
  - Controls H1, H2, SEO paragraph on homepage

### ✅ Phase 4: Global Responsive Logo System (COMPLETE - Jan 19, 2026)
- Admin-configurable logo from CMS
- Separate desktop/mobile widths for header
- Footer width configuration
- Alt text management
- Admin endpoint: `/api/admin/logo-settings` (GET, PUT)
- Public endpoint: `/api/logo`
- Header and Footer components consume logo from CMS

### ✅ Phase 5: Admin Dashboard & Analytics (COMPLETE - Jan 19, 2026)
Enhanced dashboard with comprehensive metrics:
- **Revenue Stats:** Total, This Month, This Week, Today
- **Key Metrics:** Products, Total Stock, Orders, Customers
- **Order Status Breakdown:** Pending, Confirmed, Shipped, Delivered, Cancelled (color-coded)
- **Quick Stats:** Avg Order Value, Total Discounts, Prepaid Orders, COD Orders
- **Top Selling Products:** Ranked by units sold
- **Low Stock Alerts:** Products below threshold
- **Recent Orders:** Latest 5 orders with status

### ✅ Phase 6: Product & Mockup Images (COMPLETE - Jan 19, 2026)
- Multi-image support per product (already existed)
- Product detail carousel with navigation arrows
- Thumbnail gallery for desktop
- Dot indicators for mobile

---

## Upcoming Phases

### 🔲 Phase 7: Admin Security & Operations
- User roles (Super Admin, Order Manager, etc.)
- Role-based access control
- Activity logging

### 🔲 Additional Features
- Floating GST & Margin Calculator (admin widget)
- Footer scroll fix (smooth scroll to top on footer link click - DONE)

---

## API Endpoints Summary

### Public APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/products` | GET | List products |
| `/api/products/{id}` | GET | Get product details |
| `/api/pages` | GET | List published CMS pages |
| `/api/pages/{slug}` | GET | Get CMS page by slug |
| `/api/banners` | GET | Get active homepage banners |
| `/api/sale-info` | GET | Get sale settings |
| `/api/hero-content` | GET | Get hero SEO content |
| `/api/logo` | GET | Get logo settings |
| `/api/brand-info` | GET | Get brand info |
| `/api/serviceability` | GET | Check pincode delivery |

### Admin APIs
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/admin/login` | POST | Admin authentication |
| `/api/admin/dashboard` | GET | Get analytics data |
| `/api/admin/products` | GET/POST | Product management |
| `/api/admin/orders` | GET | Order management |
| `/api/admin/cms/pages` | CRUD | CMS pages |
| `/api/admin/banners` | CRUD | Homepage banners |
| `/api/admin/sale-settings` | GET/PUT | Sale configuration |
| `/api/admin/hero-seo` | GET/PUT | Hero content |
| `/api/admin/logo-settings` | GET/PUT | Logo configuration |
| `/api/admin/delivery-settings` | GET/PUT | Delivery partners |

---

## Key Files
- `/app/backend/server.py` - Main backend (needs modularization)
- `/app/frontend/src/pages/AdminPanel.js` - Admin UI
- `/app/frontend/src/components/admin/CMSTab.js` - CMS management UI
- `/app/frontend/src/pages/CMSPage.js` - Public CMS page renderer
- `/app/frontend/src/pages/Home.js` - Homepage with CMS integration
- `/app/frontend/src/components/Header.js` - Header with CMS logo
- `/app/frontend/src/components/Footer.js` - Footer with dynamic pages

---

## Test Reports
- `/app/test_reports/iteration_9.json` - Phase 3-6 tests (32/32 passed)

## Credentials
- Admin Password: `Mayuronkarstore@9`
