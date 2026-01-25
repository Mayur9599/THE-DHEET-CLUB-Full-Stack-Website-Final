# THE DHEET CLUB - E-Commerce Platform PRD

## Original Problem Statement
Build and enhance a full-stack e-commerce platform for THE DHEET CLUB, a fast fashion t-shirt brand.

## Tech Stack
- **Frontend:** React, Tailwind CSS, react-helmet-async
- **Backend:** FastAPI, Motor (async MongoDB), bcrypt, pyotp
- **Database:** MongoDB
- **Auth:** JWT, Emergent-managed Google OAuth
- **Payments:** Razorpay (admin-configurable test/live mode)
- **Email:** Resend

---

## ✅ Phase 15: EBITDA Metric Addition (Jan 25, 2026)

### EBITDA Audit Result
- **Status:** EBITDA was NOT present in the Financial Overview
- **Action:** Added EBITDA and EBITDA % metrics

### EBITDA Implementation - COMPLETE
**Calculation (Single Source of Truth):**
- **EBITDA** = Net Revenue − Operating Expenses
- **EBITDA %** = (EBITDA ÷ Net Revenue) × 100
- Explicitly excludes: Interest, Taxes (GST), Depreciation, Amortization

**Features:**
- Real-time calculation synced with orders and expenses
- Clear KPI card with prominent display (blue/orange based on positive/negative)
- Status indicator showing "✓ Positive" or "⚠ Negative"
- Informational tooltips explaining:
  - EBITDA definition and purpose
  - EBITDA % (margin) meaning
  - Calculation formulas
- Mobile & desktop responsive layout

**Files Modified:**
- `/app/backend/server.py` - Added ebitda, ebitda_percentage to profit-loss API response
- `/app/frontend/src/components/admin/SettingsModules.js` - Added EBITDA KPI card with tooltips

**Data Integrity:**
- ✅ No duplicate metrics created
- ✅ All existing metrics unchanged (Gross Revenue, GST, Net Revenue, Total Expenses, Net Profit)
- ✅ Values stay in sync across Finance module
- ✅ No workflow or report impact

---

## ✅ Phase 14: Financial Overview Enhancements + Draggable Calculator (Jan 25, 2026)

### Task 1: Expense Section Enhancements - COMPLETE
New fields added to expense entries:
- **Expense Date:** Independent date picker for actual payment/expense date (separate from creation timestamp)
- **Payment Mode:** Dropdown with options: UPI, Bank Transfer, Credit Card, Debit Card, Cash, Cheque, Digital Wallet, Other
- **Transaction ID / Reference:** Optional field for UPI Ref, Bank Ref, Card Txn ID

**UI Order (as specified):**
1. Expense Category
2. Expense Description
3. Expense Date
4. Amount
5. Payment Mode
6. Transaction ID / Reference

**Additional Features:**
- Sort by: Date, Amount, Category (with asc/desc toggle)
- Search by Transaction ID
- Expense entries display: date badge, payment mode badge (blue), transaction ref badge (green)

**Files Modified:**
- `/app/backend/server.py` - Added expense_date, payment_mode, transaction_id fields
- `/app/frontend/src/components/admin/SettingsModules.js` - Enhanced ExpenseManagement component

**Data Safety:** All existing calculations (Net Profit, EBITDA, expense totals) remain unchanged. Backward compatible with existing expense records.

### Task 2: Draggable Calculator - COMPLETE
- Calculator icon and panel are now fully draggable anywhere on screen
- Works on both desktop (mouse) and mobile (touch)
- Drag handle visible in header (grip icon)
- No forced "always on top" behavior
- Position persists during session
- No impact on other admin UI elements

**Files Modified:**
- `/app/frontend/src/components/admin/GSTCalculator.js` - Added drag functionality

---

## ✅ Phase 13: Admin UI Updates + Branding Removal (Jan 24, 2026)

### Task 1: Finance Section Navigation Rename - COMPLETE
- **Renamed:** "Expenses" → "Financial Overview" across:
  - ✅ Sidebar navigation (desktop)
  - ✅ Bottom/mobile navigation
  - ✅ Page heading/title
- **Files Modified:**
  - `/app/frontend/src/pages/AdminPanel.js` - Tab label updated
  - `/app/frontend/src/components/admin/SettingsModules.js` - Page heading updated
- All existing metrics (Gross Profit, EBITDA, Net Profit, P&L Statement) remain unchanged and functional

### Task 2: Emergent AI Branding Removal - COMPLETE
- **Removed:** "Made with Emergent" badge from bottom-right corner
- **Method:** Template-level removal (badge HTML removed from index.html) + MutationObserver safety fallback
- **Preserved:**
  - ✅ Core scripts and SDKs (emergent-main.js for preview logging)
  - ✅ Build, deployment, and CI/CD logic
  - ✅ Runtime integrations and functionality
- **File Modified:** `/app/frontend/public/index.html`
- **Verified:** No console errors, no layout impact, works across all pages and devices

---

## ✅ Phase 12: Input Handling Fix + CTA Link Selector (Jan 21, 2026)

### Input Handling Bug Fix - COMPLETE
- **Fixed:** Spacebar and punctuation keys (comma, period, exclamation, colon, dollar sign) now work correctly in all homepage editor text inputs
- Removed `sanitizeInput()` function from onChange handlers - was causing `.trim()` to remove spaces during typing
- Added `sanitizeForSave()` for server-side sanitization only

### CTA Link Selector Feature - COMPLETE
Dynamic CTA link generation with 4 link types:
1. **Custom URL** - Direct URL input (e.g., `/shop`, `/collection/summer`)
2. **Product Category** - Select from categories or collections to auto-generate URL
3. **Price Range** - 6 pre-defined ranges (Under ₹499, Under ₹999, ₹999-₹1,499, ₹1,499-₹1,999, Above ₹1,999, Custom Range)
4. **Selected Products** - Search and select multiple products to create product-specific links

Features:
- CTA selector integrated in Hero Carousel Editor and Banner Editor
- Auto-generates shop URLs with query parameters
- Custom Range mode with min/max price inputs
- Product search with checkbox selection

---

## ✅ Phase 11: Homepage System V2 + Security Hardening (Jan 21, 2026)

### Hero Carousel Feature - COMPLETE
- Multi-slide hero carousel with autoplay
- Add/remove/reorder slides via drag
- Per-slide: headline, subheadline, CTA, media (image/video), overlay
- Carousel settings: autoplay toggle, speed, dots, arrows
- **Migration logic**: Automatically converts old single-hero format to new carousel format

### Add Section Feature - COMPLETE  
- "Add Section" button opens modal with all available sections
- Categories: Core, Products, Promotional, Trust & Social, Content, SEO
- Already-added sections greyed out with "Already added" label
- One-click add for any available section

### Security Hardening - COMPLETE (Backend)
- Rate limiting middleware
- XSS input sanitization  
- Security headers (HSTS, X-Content-Type, X-Frame-Options)
- Login attempt tracking with account lockout
- 2FA support via pyotp (backend logic ready, UI pending)

### Bug Fix
- **Fixed:** Hero Carousel Editor showing "HERO SLIDES (0)" - Now correctly loads existing slides

---

## ✅ Phase 10: Homepage Template System (Jan 21, 2026)

**MAJOR CHANGE:** Replaced complex Homepage Manager with streamlined pre-designed templates.

### What Was Removed:
- ❌ Complex fully-customizable Homepage Manager
- ❌ Manual padding/margin controls
- ❌ Device-specific overrides
- ❌ Complex section editor with 7+ tabs

### What Was Implemented:

**Pre-Installed Homepage Templates** inspired by Snitch, The Souled Store, Bluorng:

**3 Template Variants:**
1. **Minimal / Premium** - Clean brand look, 4 sections
2. **Campaign-Heavy** - Sales/discount focused, 6 sections
3. **Storytelling / Brand** - Brand building, 6 sections

**Pre-Built Sections:**
1. **Hero Section** - Full-width banner, headline, subheadline, CTA
2. **Bestsellers** - Auto-fetch bestselling products
3. **Trending** - Auto-fetch featured products
4. **Promotional Banner** - Campaign/offer banner
5. **Testimonials** - Customer reviews/social proof
6. **About Brand** - Brand story section
7. **Collections** - Shop by collection grid
8. **Lifestyle Banner** - Lifestyle imagery banner
9. **SEO Content** - 3 SEO paragraph blocks

**Content-Only Editing:**
- Edit headlines, subheadlines, CTAs - NO layout rebuilding
- Upload images/videos directly
- Toggle sections ON/OFF
- Drag-and-drop reordering
- One-click template switching
- Auto-layout with perfect spacing

**Ready-to-Use Content Included:**
- Hero headlines: "Fresh Tees. Everyday Style."
- SEO paragraphs pre-written for The Dheet Club
- All responsive styling built-in

**API Endpoints:**
- `GET /api/homepage-template` - Public endpoint
- `GET /api/admin/homepage-template` - Admin endpoint
- `PUT /api/admin/homepage-template` - Save template config

**Key Files:**
- `/app/frontend/src/components/admin/DheetHomepageTemplates.js`
- `/app/frontend/src/pages/DheetHome.js`

---

## Admin Panel Navigation
**14 tabs - Final Structure**

1. Dashboard
2. Products (with Category Management)
3. Orders
4. Returns
5. Campaigns (Coupons + QR)
6. Delivery
7. **Financial Overview** (renamed from "Expenses")
8. GST & Accounting
9. **Homepage** - Pre-designed template system
10. CMS
11. Branding
12. Typography
13. Security
14. Settings

---

## Pending Tasks

### P0 - Admin UI for Security Features (NEXT)
- Build Security tab in admin panel
- 2FA setup/verification UI
- View/manage locked accounts and blocked IPs
- Session timeout configuration

### P1 - Backend Refactoring
- Break down 5000+ line `server.py` into modular routers
- Directory structure exists at `/app/backend/routers/`

### P1 - Dynamic Typography Integration
- Connect Typography Panel to frontend components

### P2 - AdminPanel.js Cleanup
- Remove deprecated code from old components

### P2 - Code Cleanup
- Remove obsolete homepage components: `Home.js`, `DheetHome.js`, `HomepageManager.js`, `HomepageManagerV2.js`, `LivePreview.js`, `DheetHomepageTemplates.js`

---

## Credentials
- Admin Password: `Mayuronkarstore@9`

---

## 3rd Party Integrations
- **Razorpay:** Payment processing
- **Google Auth:** Emergent-managed social login
- **Resend:** Email delivery
- **APScheduler:** Background tasks
- **qrcode:** QR code generation
- **pyotp:** 2-Factor Authentication (NEW)
