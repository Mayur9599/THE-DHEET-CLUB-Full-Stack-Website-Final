# THE DHEET CLUB - E-commerce Platform PRD

## Project Overview
Premium e-commerce website for a Gen-Z men's streetwear brand named "THE DHEET CLUB". The brand identity is minimal, premium, and confident with a strict color palette.

## Brand Guidelines
- **Color Palette:** DHEET BLACK (#0E0E0E), BONE WHITE (#EDE9E2), ASH GREY (#7A7A7A), SAND BEIGE (#CFC6B8)
- **Typography:** Syne (headings), Manrope (body)
- **Brand Philosophy:** "Silent Power"

## Tech Stack
- **Frontend:** React, Tailwind CSS, React Router, react-helmet-async (SEO)
- **Backend:** FastAPI, MongoDB (motor), Resend (emails)
- **Payments:** Razorpay (test mode)
- **Authentication:** JWT + Google OAuth (Emergent Auth)

---

## COMPREHENSIVE FEATURE STATUS

### ✅ SEO Implementation (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Dynamic meta titles | ✅ | Per-page titles via react-helmet-async |
| Meta descriptions | ✅ | Custom descriptions per page |
| Open Graph tags | ✅ | og:title, og:description, og:image, og:url |
| Twitter Card tags | ✅ | summary_large_image cards |
| robots.txt | ✅ | /api/robots.txt - disallows admin, cart, auth |
| sitemap.xml | ✅ | /api/sitemap.xml - dynamic with products & categories |
| JSON-LD Schema | ⚠️ | Component ready, rendering needs refinement |
| Canonical URLs | ✅ | rel="canonical" per page |

### ✅ Delivery Partner System (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Multiple delivery partners | ✅ | Delhivery, BlueDart, DTDC pre-configured |
| Customizable tracking statuses | ✅ | 7 stages: Placed → Confirmed → Processing → Shipped → In Transit → Out for Delivery → Delivered |
| Manual tracking updates | ✅ | Admin can add custom tracking entries |
| Tracking history log | ✅ | Full timeline per order |
| Partner management | ✅ | Add/edit/delete delivery partners |
| Tracking URL templates | ✅ | Per-partner URL generation |
| API: GET /admin/tracking-statuses | ✅ | Get customizable stages |
| API: PUT /admin/tracking-statuses | ✅ | Update tracking stages |
| API: POST /admin/orders/{id}/tracking-update | ✅ | Add tracking entry |

### ✅ Email Notification System (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Order confirmation email | ✅ | Sent on successful payment |
| Order shipped email | ✅ | Sent when status → shipped |
| Order delivered email | ✅ | Sent when status → delivered |
| Order cancelled email | ✅ | Sent when status → cancelled |
| Return approved email | ✅ | Admin toggle |
| Return rejected email | ✅ | Admin toggle |
| Email templates | ✅ | Professional HTML templates in email_templates.py |
| Admin settings | ✅ | Settings > Email - toggle each notification type |
| **Requires:** Resend API key | ⚠️ | Set RESEND_API_KEY in backend/.env |

### ✅ Abandoned Cart Recovery (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Cart tracking | ✅ | Tracks user cart activity |
| 1-hour reminder email | ✅ | First recovery email |
| 24-hour reminder email | ✅ | Second recovery email with optional coupon |
| Admin-configurable delays | ✅ | Customize timing (default: 1hr, 24hr) |
| Coupon selection | ✅ | Admin picks which coupon to include in each email |
| Enable/disable toggle | ✅ | Turn recovery on/off |
| Manual email trigger | ✅ | Admin can manually send recovery to any cart |
| Abandoned carts list | ✅ | View all abandoned carts in admin |
| **Requires:** Background scheduler | ⚠️ | For automatic emails (manual trigger works) |

### ✅ Coupon Management (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Percentage discounts | ✅ | e.g., DHEET10 = 10% off |
| Flat discounts | ✅ | e.g., FLAT100 = ₹100 off |
| Maximum discount cap | ✅ | For percentage coupons |
| Minimum cart value | ✅ | Configurable |
| Usage limits (total/per user) | ✅ | Max uses configurable |
| Validity period | ✅ | Start/end date & time |
| First order only | ✅ | Toggle restriction |
| Admin CRUD | ✅ | Full create/edit/delete |
| Filter by status | ✅ | All, Active, Scheduled, Expired, Disabled, Exhausted |

### Previous Features (Still Working)
- Product Management with stock per size ✅
- Category & Collection Management ✅
- Size Management ✅
- Order & Returns Management ✅
- Social Media Integration ✅
- Contact Details Management ✅
- Address Management ✅
- Order Tracking Page (/track) ✅
- Google OAuth Authentication ✅
- Razorpay Payment Integration ✅

---

## Admin Panel Features Summary

### Tabs Overview
1. **Dashboard** - Stats, low stock alerts, recent orders
2. **Products** - Full CRUD, images, stock, filters
3. **Orders** - Order list, status updates, tracking
4. **Returns** - Return requests, approve/reject, stock restore
5. **Coupons** - Full coupon management with analytics
6. **Settings** - 6 sections:
   - **Brand** - Name, logo, social links
   - **Store** - Currency, tax settings
   - **Contact** - Multiple contacts with visibility
   - **Addresses** - Warehouse, return address
   - **Email** - Toggle email notifications
   - **Cart Recovery** - Abandoned cart recovery settings

---

## API Endpoints

### Public
- `GET /api/products` - All products
- `GET /api/products/{id}` - Single product
- `GET /api/categories` - Active categories
- `GET /api/track/{order_id}` - Public tracking
- `GET /api/brand-info` - Contact details & social links
- `POST /api/apply-coupon` - Validate and apply coupon
- `GET /api/sitemap.xml` - SEO sitemap
- `GET /api/robots.txt` - SEO robots directives

### Admin (Protected)
- `GET/PUT /api/admin/email-settings` - Email notification toggles
- `GET/PUT /api/admin/abandoned-cart/settings` - Cart recovery config
- `GET /api/admin/abandoned-carts` - List abandoned carts
- `POST /api/admin/abandoned-cart/{id}/send-recovery` - Manual recovery email
- `GET/PUT /api/admin/tracking-statuses` - Customizable tracking stages
- `POST /api/admin/orders/{id}/tracking-update` - Add tracking entry
- `GET /api/admin/orders/{id}/tracking-history` - Get tracking timeline

---

## Admin Credentials
- **URL:** `/admin`
- **Password:** `Mayuronkarstore@9`

---

## Required API Keys

| Service | Environment Variable | Purpose | Status |
|---------|---------------------|---------|--------|
| Resend | `RESEND_API_KEY` | Send emails | ⚠️ Required for email delivery |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Payments | ✅ Test keys configured |
| MongoDB | `MONGO_URL` | Database | ✅ Configured |

---

## Testing
- **Test Reports:** `/app/test_reports/iteration_7.json`
- **Backend Tests:** 21/21 passing (P1 features)
- **Previous Tests:** 20/20 (Coupon system), 30/30 (Admin Panel V2)

---

## Last Updated
January 18, 2026

## Change Log

### Jan 18, 2026 (P1 Features Implementation)
**1. SEO Implementation:**
- Added react-helmet-async for dynamic meta tags
- Created SEO component with page-specific configurations
- Implemented sitemap.xml with dynamic products/categories
- Implemented robots.txt with proper directives
- Open Graph and Twitter Card tags working

**2. Delivery Partner System:**
- Added customizable 7-stage tracking statuses
- Tracking history log per order
- Manual tracking update entries
- API endpoints for tracking management

**3. Email Notification System:**
- Professional HTML email templates (order confirmation, shipped, delivered, cancelled)
- Admin Settings > Email tab with 6 toggles
- Automatic email on order status changes
- Requires Resend API key for actual delivery

**4. Abandoned Cart Recovery:**
- Cart activity tracking
- 1hr and 24hr recovery email triggers
- Admin-configurable delays and coupon selection
- Manual recovery email trigger
- Abandoned carts list in admin

### Jan 18, 2026 (UI Fixes & Coupon System)
- Fixed Home page header overlap on desktop
- Completed Coupon Management System

---

## Upcoming Tasks (P2)
- Add background job scheduler for automatic abandoned cart emails
- Refactor `server.py` (~2000 lines) into modular FastAPI routers
- Refactor `AdminPanel.js` into smaller tab components
- Enhance JSON-LD structured data rendering

## Future Tasks (P3)
- WhatsApp Business API notifications
- Live courier API integration (Shiprocket, Delhivery)
- Admin dashboard low-stock notification UI

---

## Project Health
- **Working:** All core e-commerce features + P1 features functional
- **Mocked/Requires Keys:**
  - Razorpay uses test credentials
  - Resend requires API key for email delivery
  - Abandoned cart auto-emails need background scheduler

## Files of Reference
- `/app/frontend/src/components/SEO.js` - SEO component
- `/app/backend/email_templates.py` - Email HTML templates
- `/app/backend/server.py` - Main backend (includes all P1 endpoints)
- `/app/frontend/src/pages/AdminPanel.js` - Admin dashboard
