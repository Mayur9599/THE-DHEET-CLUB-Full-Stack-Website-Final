# THE DHEET CLUB - E-Commerce Platform PRD

## Original Problem Statement
Build and enhance a full-stack e-commerce platform for THE DHEET CLUB, a men's streetwear brand.

## Tech Stack
- **Frontend:** React, Tailwind CSS, react-helmet-async
- **Backend:** FastAPI, Motor (async MongoDB), bcrypt
- **Database:** MongoDB
- **Auth:** JWT, Emergent-managed Google OAuth
- **Payments:** Razorpay (admin-configurable test/live mode)
- **Email:** Resend

---

## Phase Completion Status

### ✅ Phase 1-6: COMPLETE (Shiprocket removal, courier-agnostic system, CMS, logo system)

### ✅ Phase 7: Admin Security & Operations (Jan 19, 2026)
- Password Management (view, change, reset)
- Role-Based Access Control (RBAC) - 4 admin roles
- Activity Logging
- GST & Margin Calculator Widget

### ✅ Phase 8: Dynamic Admin Settings (Jan 20, 2026)

**Expense Management & P/L System:**
- Custom expense categories (user-definable)
- Monthly expense tracking
- Profit/Loss calculations from orders and expenses
- Expense breakdown by category
- Endpoints: `/api/admin/expense-categories`, `/api/admin/expenses`, `/api/admin/profit-loss`

**Copyright Settings:**
- Dynamic footer copyright management
- Auto or manual year mode
- Brand name customization
- Custom format support with placeholders
- Live preview
- Endpoints: `/api/admin/copyright-settings`, `/api/copyright`

**Grid View Presets:**
- Standard options: 2-col, 3-col, 4-col
- Device-specific presets (desktop, tablet, mobile)
- Visual preset previews
- Endpoints: `/api/admin/grid-settings`, `/api/grid-settings`

**Header Size Adjuster:**
- Dynamic header height (desktop/mobile)
- Logo max height settings
- Horizontal padding controls
- Sticky header toggle
- Background/text color customization
- Live preview
- Endpoints: `/api/admin/header-settings`, `/api/header-settings`

**Announcement Bar Settings:**
- Enable/disable announcement bar
- Multi-message support with auto-scroll
- Navigation arrows (desktop) / dots indicator (mobile)
- Dismiss button with session storage persistence
- **Size Adjuster:** Bar height (30-60px), font size desktop (10-18px), font size mobile (8-16px)
- Background/text color customization
- Live preview in admin panel
- Endpoints: `/api/admin/announcement-settings`, `/api/announcement`

**Frontend Announcement Bar (Jan 20, 2026):**
- Displays above header when enabled
- Shows admin-configured messages with links
- Auto-scrolls with configurable speed (pauses on hover)
- Responsive design with mobile dots indicator
- Dynamic height adjustment pushes header down
- Session-based dismiss (resets on new session)

---

## Admin Panel Navigation
1. Dashboard - Analytics & KPIs
2. Products - Product management
3. Orders - Order management
4. Returns - Returns processing
5. Coupons - Discount codes
6. Delivery - Delivery partners
7. **Expenses** - Expense Management & P/L
8. CMS - Content management
9. Branding - Logo & Favicon
10. Security - Password, Admin Users, Activity Logs
11. Settings - Brand, Store, Payment, Contact, Email, Cart Recovery, Copyright, Grid, Header, Announcements

---

## Key Files Updated (Jan 20, 2026)
- `/app/backend/server.py` - Added expense, copyright, grid, header, announcement APIs with size settings
- `/app/frontend/src/pages/AdminPanel.js` - Added Expenses tab, integrated SettingsModules
- `/app/frontend/src/components/admin/SettingsModules.js` - CopyrightSettings, GridSettings, HeaderSettings, AnnouncementSettings (with size adjusters), ExpenseManagement components
- `/app/frontend/src/components/Header.js` - Updated to use dynamic header settings and include AnnouncementBar
- `/app/frontend/src/components/AnnouncementBar.js` - **NEW:** Public-facing announcement bar with dismiss, navigation, auto-scroll

---

## Testing Status
- **Backend:** 72/72 tests passed (iterations 10, 11, 12, 13)
- **Frontend:** All UI components verified working
- **Test Files:** `/app/tests/test_global_search_lazy_image.py`, etc.

---

## Recently Completed (Jan 20, 2026)

### Global Admin Search System ✅
A comprehensive search across all admin features:

**Search Scope (12 Categories):**
- Homepage Sections
- Products, Categories, Collections
- Orders
- Settings (all types)
- Coupons, Delivery Partners
- Expense Categories
- CMS Pages
- Admin Users
- Admin Pages (static navigation)

**Features:**
- **Real-time search** with 300ms debounce
- **Fuzzy matching** (case-insensitive, 1 char tolerance)
- **Keyboard shortcuts:** Ctrl/Cmd + K to open, ESC to close
- **Arrow key navigation** with Enter to select
- **Deep-links** navigate directly to exact settings
- **Quick Actions** shown before typing
- **Mobile-friendly** modal overlay

**Key Files:**
- `/app/frontend/src/components/admin/GlobalSearch.js`
- `/app/backend/server.py` (lines ~1006-1200)

**APIs:**
- `GET /api/admin/global-search?q=query` - Main search
- `GET /api/admin/global-search/suggestions?q=query` - Autocomplete

### LazyImage Component ✅
Performance optimization for product images:

**Features:**
- Intersection Observer with 100px rootMargin (early loading)
- Skeleton placeholder with pulse animation
- Error fallback for unavailable images
- Configurable threshold

**Key Files:**
- `/app/frontend/src/components/LazyImage.js`
- `/app/frontend/src/pages/Home.js` (uses LazyImage)

### Backend Router Modules (Partial) ✅
Created modular router structure under `/app/backend/routers/`:
- `deps.py` - Shared dependencies (db, auth functions)
- `admin/homepage.py` - Homepage CMS routes
- `admin/search.py` - Global search routes
- Note: Routes still inline in server.py, modules prepared for future refactoring

---

## Credentials
- Admin Password: `Mayuronkarstore@9`

---

## Upcoming Tasks
1. **Lazy loading & Performance:** Product grid lazy loading
2. **Backend Refactoring:** Break server.py into APIRouter modules

## Future/Backlog
- Deployment (51 credits reserved)
- AdminPanel.js state management optimization

---

## Recently Completed (Jan 20, 2026)

### Homepage CMS Management System ✅
A fully dynamic and deeply customizable homepage management system:

**Section Types Supported:**
- Hero Banner (with image/video backgrounds)
- Product Grid (Featured, Bestsellers, New Arrivals, On Sale)
- Text Statement (brand quotes)
- CTA Banner (promotional banners)
- Collection Highlight
- Image Banner

**Per-Section Controls:**
- Enable/disable section
- Reorder with up/down arrows
- Background type: solid color, gradient, image, video
- Responsive settings for desktop/tablet/mobile
- Custom padding per device

**Text Customization:**
- Heading and subheading text
- Font family (Syne, Manrope, Inter, Roboto, etc.)
- Font size, weight, alignment
- Text color, letter spacing, line height

**Button/CTA Customization:**
- Button text and link (internal/external)
- Style: filled, outline, text
- Background, text, border colors
- Hover effects
- Border radius, padding
- Device-specific visibility

**Version Control:**
- Save current version (keeps last 10)
- Restore previous versions
- Auto-saves before restore

**Key Files:**
- `/app/frontend/src/components/admin/HomepageCMS.js` - Admin CMS editor
- `/app/frontend/src/pages/Home.js` - Dynamic frontend renderer

**APIs:**
- `GET /api/homepage` - Public: enabled sections
- `GET/PUT/POST/DELETE /api/admin/homepage-sections` - Admin CRUD
- `PUT /api/admin/homepage-sections-reorder` - Reorder sections
- `GET/POST /api/admin/homepage-versions` - Version history
- `POST /api/admin/homepage-versions/{id}/restore` - Restore version
