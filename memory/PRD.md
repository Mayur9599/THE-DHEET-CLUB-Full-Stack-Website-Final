# THE DHEET CLUB - E-commerce Platform PRD

## Project Overview
Premium e-commerce website for a Gen-Z men's streetwear brand named "THE DHEET CLUB". The brand identity is minimal, premium, and confident with a strict color palette.

## Brand Guidelines
- **Color Palette:** DHEET BLACK (#0E0E0E), BONE WHITE (#EDE9E2), ASH GREY (#7A7A7A), SAND BEIGE (#CFC6B8)
- **Typography:** Syne (headings), Manrope (body)
- **Brand Philosophy:** "Silent Power"

## Tech Stack
- **Frontend:** React, Tailwind CSS, React Router, react-helmet-async (SEO)
- **Backend:** FastAPI, MongoDB (motor), APScheduler, Resend (emails)
- **Payments:** Razorpay (test mode)
- **Shipping:** Shiprocket API integration
- **Authentication:** JWT + Google OAuth (Emergent Auth)

---

## COMPREHENSIVE FEATURE STATUS

### ✅ APScheduler - Background Jobs (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Scheduler startup | ✅ | Starts automatically with backend |
| Abandoned Cart Recovery Job | ✅ | Runs every 15 minutes |
| Shiprocket Tracking Sync Job | ✅ | Runs every 1 hour |
| Job configuration | ✅ | Uses IntervalTrigger from APScheduler |

### ✅ Shiprocket Integration (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| API Authentication | ✅ | Token-based auth (valid 240 hours) |
| Settings Management | ✅ | Admin can configure email, password, pickup location |
| Test Connection | ✅ | Verify API credentials |
| Courier Serviceability | ✅ | Get available couriers for route |
| Create Shipment | ✅ | Create order in Shiprocket |
| Assign Courier & AWB | ✅ | Get tracking number |
| Tracking Status | ✅ | Get shipment tracking details |
| Cancel Shipment | ✅ | Cancel orders if needed |
| Label Generation | ✅ | Generate shipping label PDF |
| Webhook Endpoint | ✅ | Receive real-time tracking updates |
| Admin UI Tab | ✅ | Full Shiprocket management in admin panel |
| **Requires:** Shiprocket account | ⚠️ | Create API user at shiprocket.in |

### ✅ Abandoned Cart Recovery (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Automatic 1hr email | ✅ | APScheduler job every 15 min |
| Automatic 24hr email | ✅ | With optional coupon |
| Configurable delays | ✅ | Admin can set custom delays |
| Coupon selection | ✅ | Choose coupon for each email |
| Enable/disable toggle | ✅ | Turn recovery on/off |
| Manual email trigger | ✅ | Admin can send to specific cart |
| Abandoned carts list | ✅ | View all abandoned carts |
| **Requires:** Resend API key | ⚠️ | For actual email delivery |

### ✅ SEO Implementation (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Dynamic meta titles | ✅ | Per-page via react-helmet-async |
| Meta descriptions | ✅ | Custom descriptions per page |
| Open Graph tags | ✅ | og:title, og:description, og:image |
| Twitter Card tags | ✅ | summary_large_image cards |
| robots.txt | ✅ | /api/robots.txt |
| sitemap.xml | ✅ | /api/sitemap.xml |
| Canonical URLs | ✅ | rel="canonical" per page |

### ✅ Email Notification System (Completed Jan 18, 2026)
| Feature | Status | Notes |
|---------|--------|-------|
| Order confirmation | ✅ | Auto on payment |
| Order shipped | ✅ | Auto on status change |
| Order delivered | ✅ | Auto on status change |
| Order cancelled | ✅ | Admin toggle |
| Return emails | ✅ | Approved/rejected |
| Admin settings | ✅ | Toggle each notification |

### Previous Features (All Working)
- Product Management with stock per size ✅
- Category & Collection Management ✅
- Size Management ✅
- Order & Returns Management ✅
- Coupon Management System ✅
- Social Media Integration ✅
- Contact Details Management ✅
- Address Management ✅
- Order Tracking Page (/track) ✅
- Google OAuth Authentication ✅
- Razorpay Payment Integration ✅

---

## Admin Panel Tabs

1. **Dashboard** - Stats, low stock alerts, recent orders
2. **Products** - Full CRUD, images, stock, filters
3. **Orders** - Order list, status updates, tracking
4. **Returns** - Return requests, approve/reject
5. **Coupons** - Full coupon management
6. **Shiprocket** - NEW! Live courier integration
   - Connection status
   - API credentials
   - Orders ready to ship
   - Courier selection
   - Webhook URL setup
7. **Settings** - 6 sections:
   - Brand, Store, Contact, Addresses
   - Email notifications
   - Cart Recovery settings

---

## API Endpoints

### Shiprocket (Admin)
- `GET/PUT /api/admin/shiprocket/settings` - API credentials
- `POST /api/admin/shiprocket/test-connection` - Test API auth
- `GET /api/admin/shiprocket/couriers` - Get couriers for route
- `POST /api/admin/orders/{id}/ship-with-shiprocket` - Ship order
- `GET /api/admin/shiprocket/track/{awb}` - Get tracking

### Shiprocket Webhook
- `POST /api/webhooks/shiprocket` - Receive tracking updates

### Abandoned Cart
- `GET/PUT /api/admin/abandoned-cart/settings` - Recovery config
- `GET /api/admin/abandoned-carts` - List abandoned carts
- `POST /api/admin/abandoned-cart/{id}/send-recovery` - Manual send

---

## Required API Keys

| Service | Environment Variable | Purpose | Status |
|---------|---------------------|---------|--------|
| Shiprocket | `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` | Live courier | ⚠️ Required |
| Resend | `RESEND_API_KEY` | Send emails | ⚠️ Required |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Payments | ✅ Test keys |
| MongoDB | `MONGO_URL` | Database | ✅ Configured |

---

## Testing Reports
- **Iteration 8:** 17/17 backend tests (Shiprocket + APScheduler)
- **Iteration 7:** 21/21 backend tests (P1 features)
- **Iteration 6:** 20/20 backend tests (Coupon system)

---

## Last Updated
January 18, 2026

## Change Log

### Jan 18, 2026 (APScheduler + Shiprocket Integration)
**1. APScheduler Implementation:**
- Installed APScheduler 3.11.2
- Two background jobs:
  - `abandoned_cart_recovery` - every 15 minutes
  - `shiprocket_tracking_sync` - every 1 hour
- Auto-starts on backend startup
- Processes carts needing 1hr and 24hr recovery emails

**2. Shiprocket Integration:**
- Complete `ShiprocketService` class with:
  - API authentication (token valid 240 hours)
  - Courier serviceability check
  - Order creation and courier assignment
  - AWB tracking
  - Order cancellation
  - Label generation
- Admin panel Shiprocket tab with:
  - Connection status indicator
  - API credentials form
  - Orders ready to ship list
  - Courier selection modal
  - Webhook URL for real-time updates
- Webhook endpoint for tracking updates
- 17/17 tests passing

### Jan 18, 2026 (P1 Features)
- SEO Implementation (meta tags, OG, sitemap, robots.txt)
- Delivery Partner System (manual tracking)
- Email Notification System (Resend)
- Abandoned Cart Recovery (admin-configurable)

### Jan 18, 2026 (UI Fixes & Coupon System)
- Fixed Home page header overlap
- Completed Coupon Management System

---

## Setup Instructions

### 1. Shiprocket Setup
1. Create account at https://shiprocket.in
2. Go to Settings → API → Create API User
3. In Admin Panel → Shiprocket tab:
   - Enter API Email and Password
   - Click "Test Connection"
   - Add pickup location name (must match Shiprocket settings)
4. Configure webhook in Shiprocket dashboard:
   - URL: `{YOUR_DOMAIN}/api/webhooks/shiprocket`
   - Events: All tracking updates

### 2. Email Setup
1. Create account at https://resend.com
2. Get API key
3. Add to `/app/backend/.env`:
   ```
   RESEND_API_KEY=your_key_here
   ```

---

## Admin Credentials
- **URL:** `/admin`
- **Password:** `Mayuronkarstore@9`

---

## Project Health
- **Working:** All core e-commerce + shipping + emails
- **Requires Keys:**
  - Shiprocket API credentials for live shipping
  - Resend API key for email delivery
  - Razorpay live keys for production payments
