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

## ✅ Phase 18: Footer & CMS Audit + Fix (Feb 2, 2026)

### Audit Findings

**Footer Issues Identified:**
| Issue | Status |
|-------|--------|
| "Our Story" duplicated in Quick Links AND Legal | ❌ FIXED |
| "Our Story" should be "About Us" | ❌ FIXED |
| Footer links not CMS-configurable | ❌ FIXED |
| No footer section assignment | ❌ FIXED |

### Fixes Implemented

**1. Database Schema Enhancement**
- Added `footer_section` field to CMS pages: `"quick_links"` or `"legal"`
- Updated Pydantic model with `footer_section: Optional[str] = "legal"`

**2. Data Migration**
- Renamed "Our Story" → "About Us"
- Assigned footer sections:
  - `About Us` → `quick_links`
  - `Terms & Conditions` → `legal`
  - `Privacy Policy` → `legal`
  - `Shipping Policy` → `legal`
  - `Returns & Refunds` → `legal`

**3. Footer Component Update**
- Dynamically renders pages based on `footer_section` field
- Quick Links: Shows pages with `footer_section: "quick_links"` + static links (Contact, Track Order)
- Legal: Shows pages with `footer_section: "legal"`

**4. Admin CMS Enhancement**
- Added "Footer Section" dropdown in page editor
- Shows footer section badge in page list
- Full CMS control over footer placement

### Result
- ✅ No duplicate links
- ✅ Proper categorization (Quick Links vs Legal)
- ✅ Fully CMS-driven footer management
- ✅ Changes reflect instantly on frontend

**Files Modified:**
- `/app/backend/server.py` - Added footer_section field
- `/app/frontend/src/components/Footer.js` - Dynamic section rendering
- `/app/frontend/src/components/admin/CMSTab.js` - Footer section selector

---

## ✅ Phase 17: Mobile Hero Fix & Performance Optimization (Feb 1, 2026)

### Issue 1: Mobile Hero Carousel Not Displaying - FIXED
**Root Causes:**
1. `onError` handler was hiding images with `display: none` - caused blank hero on mobile
2. No fallback gradient when image failed to load
3. Missing mobile-specific min-height settings causing height collapse

**Fixes Applied:**
- Always render gradient fallback as base layer (z-0)
- Layer hero image on top (z-1) with proper error handling
- Removed destructive `display: none` on error
- Added `imageLoadStates` tracking to show fallback on load failure
- Added responsive min-height: 70vh (mobile) → 80vh (sm) → 85vh (md) → 90vh (lg)

### Issue 2: Unified Carousel Rendering - FIXED
- Single source of truth for carousel data
- No device-based conditional rendering
- Identical carousel structure across all breakpoints
- Proper z-index layering: fallback(0) → image(1) → overlay(2) → content(10) → navigation(20)

### Issue 3: Image Sync & Caching - FIXED
- Added `getHeroMediaUrl()` helper for consistent URL resolution
- Added cache busting for fresh uploads via unique filenames
- Cache headers added: `Cache-Control: public, max-age=31536000, immutable`
- Preload next slide image for smooth transitions

### Issue 4: Responsive Image Handling - FIXED
- Proper `object-cover` with `object-position: center center`
- `loading="eager"` for first slide (LCP optimization)
- `fetchPriority="high"` for first slide
- `loading="lazy"` for subsequent slides

### Issue 5: Performance Optimizations - IMPLEMENTED
- Critical CSS inlined in `index.html` for hero section
- Preconnect hints for external resources
- Hero fallback gradient prevents CLS
- `#root { min-height: 100vh }` prevents layout shift

### Test Results
- ✅ Mobile (375px): Hero visible, image loads, text readable, CTA works
- ✅ Tablet (768px): Balanced layout, gradient fallback for empty slides
- ✅ Desktop (1920px): Full hero display with all features

**Files Modified:**
- `/app/frontend/src/pages/DheetHomeV2.js` - Complete hero carousel rewrite
- `/app/frontend/public/index.html` - Critical CSS, preconnect hints
- `/app/backend/server.py` - Cache headers for hero images

---

## ✅ Phase 16: Hero Carousel Image Upload Fix & Enhancement (Feb 1, 2026)

### Root Cause Analysis - COMPLETE
**Issue:** Images uploaded in Hero Carousel admin were not visible in preview or frontend.

**Root Causes Identified:**
1. **URL Generation Bug:** The backend was generating absolute URLs with quoted environment variables (e.g., `"https://..."` with quotes included)
2. **State Update Bug:** Multiple sequential `updateSlide()` calls caused stale state overwrites - the second call was overwriting the first call's changes because React state updates are asynchronous
3. **Frontend URL Resolution:** Relative URLs (`/api/uploads/...`) weren't being resolved to full URLs on the frontend

**Fixes Applied:**
- Changed backend to return relative URLs (`/api/uploads/homepage/...`)
- Added `getMediaUrl()` helper in frontend to resolve relative URLs
- Combined multiple state updates into a single atomic update to prevent race conditions
- Added `API_BASE` constant in frontend for URL resolution

### Image Validation Rules - COMPLETE
- **Max file size:** 1200KB for images, 50MB for videos
- **Allowed aspect ratios:** 16:9, 21:9, 3:1 (with ±3% tolerance)
- **Allowed formats:** JPG, PNG, WEBP
- Clear error messages for invalid uploads

### Auto-Resize & Compression - COMPLETE
On upload:
- Auto-resize to target width (1920px desktop, 1024px tablet, 640px mobile)
- Auto-compress with optimized quality settings (85% desktop, 82% tablet, 78% mobile)
- Auto-convert to WEBP format for optimal file size
- Never upscale small images
- Typical savings: 40-50% file size reduction

### UI Enhancements - COMPLETE
- Upload progress indicator with spinner
- Validation requirements shown in upload area:
  - 📐 Aspect: 16:9, 21:9, or 3:1
  - 📦 Max size: 1200KB
  - 🖼️ Format: JPG, PNG, WEBP
- Device preview indicators showing Desktop ✓, Tablet ✓, Mobile ✓
- Toast notifications for upload success and optimization savings

### Frontend Safety - COMPLETE
- Images load properly with error fallback handlers
- Gradient fallback when no image is set
- Responsive rendering across all device sizes
- Landing page remains fully CMS-controlled

**Files Modified:**
- `/app/backend/server.py` - Enhanced media upload endpoint with validation, compression, WEBP conversion
- `/app/frontend/src/components/admin/DheetHomepageTemplatesV2.js` - Fixed state update bug, added URL helper, enhanced upload UI
- `/app/frontend/src/pages/DheetHomeV2.js` - Added URL resolution for hero images

### Testing Results
- ✅ Admin preview shows uploaded image immediately
- ✅ Frontend hero displays image after publish
- ✅ Mobile responsive (375px) - image scales correctly
- ✅ Tablet responsive (768px) - balanced layout
- ✅ Desktop (1920px) - full-width hero
- ✅ Image optimization working (45% size reduction in tests)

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

## ✅ Phase 20: Full System Audit & SEO Single Source of Truth (Feb 2, 2026)

### Audit Summary

| Area | Status | Notes |
|------|--------|-------|
| Footer CMS | ✅ Working | Fully CMS-driven with footer_section field |
| Order Automation | ✅ Working | Stock auto-reduces on payment |
| Financial Dashboard | ✅ Working | GST (CGST/SGST/IGST), EBITDA, P&L automated |
| Security Tab | ✅ Working | 2FA, blocked IPs, activity logs |
| Hero Carousel | ✅ Working | Image uploads with auto-optimization |
| Logo/Brand Settings | ✅ Working | Admin-controlled |
| SEO Settings | ⚠️ FIXED | Was hardcoded, now CMS-controlled |

### Issues Fixed

**1. SEO Settings - Single Source of Truth (NEW)**
- Created `/app/frontend/src/context/SEOContext.js` - SEO context provider
- Updated `/app/frontend/src/components/SEO.js` - Now fetches from API
- Added SEO Settings UI in Admin Panel → Settings → SEO tab
- Backend endpoints:
  - `GET /api/seo-settings` - Public endpoint for frontend
  - `GET /api/admin/seo-settings` - Admin get
  - `PUT /api/admin/seo-settings` - Admin update

**SEO Settings Now Editable:**
- Site Name
- Default Page Title
- Default Meta Description
- Keywords
- Default Share Image
- Organization Description (Schema.org)
- Social Media Links (Instagram, Facebook, Twitter, YouTube)

### Files Modified
- `/app/backend/server.py` - Added SEO settings endpoints
- `/app/frontend/src/context/SEOContext.js` - NEW
- `/app/frontend/src/components/SEO.js` - Refactored to use context
- `/app/frontend/src/components/admin/StoreSettings.js` - Added SEO tab
- `/app/frontend/src/App.js` - Added SEOProvider

---

## ✅ Phase 19: Admin UI for Security Features (Feb 2, 2026)

### Features Implemented

**Security Tab Enhancement - 6 Sub-Sections:**

1. **Password Section** (existing)
   - View current admin password
   - Change password form with validation

2. **2FA Setup Section** (NEW)
   - View current 2FA status (enabled/not enabled)
   - Setup 2FA with QR code generation
   - Manual secret entry option
   - 6-digit verification code input
   - Enable/Disable 2FA functionality
   - QR code via api.qrserver.com

3. **Admin Users Section** (existing)
   - View/create/delete admin users
   - Role assignment (super_admin, order_manager, product_manager, content_manager)
   - Active/inactive status toggle

4. **Blocked IPs Section** (NEW)
   - View list of blocked IP addresses
   - Unblock IP addresses
   - Shows block reason and timestamp
   - Empty state when no IPs blocked

5. **Activity Logs Section** (existing)
   - View recent admin activity
   - Shows user, action, details, timestamp

6. **Security Status Section** (NEW)
   - Overview of 8 security features:
     - SSL Enforced ✓
     - Rate Limiting ✓
     - XSS Protection ✓
     - CSRF Protection ✓
     - Security Headers ✓
     - Input Sanitization ✓
     - Login Lockout ✓
     - 2FA Available ✓
   - Security Best Practices recommendations

**Files Modified:**
- `/app/frontend/src/pages/AdminPanel.js` - Enhanced SecurityTab component (lines 3493-4130)

**Backend Endpoints Used:**
- `GET /api/security/status` - Public security status
- `GET /api/admin/2fa/status` - Check 2FA enabled
- `POST /api/admin/2fa/setup` - Initiate 2FA setup
- `POST /api/admin/2fa/verify` - Verify and activate 2FA
- `POST /api/admin/2fa/disable` - Disable 2FA
- `GET /api/admin/security/blocked-ips` - List blocked IPs
- `POST /api/admin/security/unblock-ip` - Unblock IP

### Test Results
- Backend: 100% (14/14 tests passed)
- Frontend: 100% (All features working)

---

## Pending Tasks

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
- **pyotp:** 2-Factor Authentication
