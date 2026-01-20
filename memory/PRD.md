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

---

### Typography Control Panel ✅ (Jan 20, 2026)
A comprehensive typography management system with premium fonts:

**Pre-Installed Premium Fonts (14 total):**
- **Luxury:** Playfair Display, Cormorant Garamond
- **Streetwear:** Bebas Neue, Oswald, Anton
- **Minimal:** Inter, Poppins, DM Sans
- **Editorial:** Libre Baskerville, Lora
- **Clean:** Work Sans, Source Sans 3
- **Default:** Syne (brand primary), Manrope (brand secondary)

**Font Presets:**
- Luxury: Playfair Display + Cormorant Garamond
- Streetwear: Bebas Neue + Oswald
- Minimal: Inter + DM Sans
- Editorial: Libre Baskerville + Lora
- Default: Syne + Manrope

**Section-Wise Typography Controls (9 sections):**
- Headings (H1-H6)
- Body Text
- Buttons & CTAs
- Navigation Menu
- Product Titles
- Product Prices
- Announcement Bar
- Banner/Hero Text
- Footer Text

**Per-Section Settings:**
- Font Family (select from library)
- Font Weight (Light to Extra Bold)
- Font Size (device-specific: Desktop, Tablet, Mobile)
- Letter Spacing (Tighter to Widest)
- Line Height (1 to 2)
- Text Transform (none, uppercase, lowercase, capitalize)

**Device Selector:**
- Desktop, Tablet, Mobile toggle
- Each section has device-specific font sizes

**Custom Font Upload:**
- Upload .woff2/.woff files
- Uploaded fonts appear in font selector dropdowns

**Key Files:**
- `/app/frontend/src/components/admin/TypographyPanel.js` - Admin typography control UI
- `/app/frontend/public/fonts/fonts.css` - @font-face rules for all fonts
- `/app/frontend/public/fonts/[category]/` - Font files organized by category
- `/app/backend/server.py` - Typography APIs (lines 1006-1270)

**APIs:**
- `GET /api/admin/typography` - Get typography settings
- `PUT /api/admin/typography` - Update typography settings
- `GET /api/admin/font-library` - Get available fonts by category
- `GET /api/admin/font-presets` - Get preset configurations
- `POST /api/admin/font-presets` - Create custom preset
- `POST /api/admin/custom-fonts` - Upload custom font
- `DELETE /api/admin/custom-fonts/{id}` - Delete custom font
- `GET /api/typography` - Public: typography for frontend
- `GET /api/fonts` - Public: active fonts list

---

### Multi-Category & Color Variants System ✅ (Jan 20, 2026)

**Multi-Category Product Assignment:**
- Products can belong to multiple categories simultaneously
- Category chips display on product cards in admin with remove (×) button
- "+ Add" dropdown to add additional categories
- Products appear in ALL assigned categories on homepage/shop
- Backward compatible: `category` (single) and `categories` (array) fields

**Enhanced Category Management:**
- Full CRUD operations (Create, Read, Update, Delete)
- Inline editing for name, slug, description
- Status toggle (Active/Inactive)
- Up/Down arrows for reordering display order
- "Add Category" form with auto-generated slug
- Accessed via Products tab → Categories button

**Color Variants with Stock per Size/Color:**
- Color variants: `[{id, name, hex, images, stock: {S: 5, M: 10, ...}}]`
- Stock tracked per size AND color combination
- Quick select from 10 preset colors (Black, White, Navy, Grey, Red, Green, Blue, Beige, Olive, Maroon)
- Custom color picker for hex codes
- Color swatches (small circles) display on frontend product cards
- "Manage Colors & Stock" modal for existing products
- "+ Add Color Variants" link on product cards

**Key Files:**
- `/app/frontend/src/components/admin/EnhancedProductModal.js` - Multi-category and color variants UI
- `/app/frontend/src/components/admin/CategoryManagement.js` - Full category CRUD and reorder
- `/app/frontend/src/pages/AdminPanel.js` - ColorManagerModal, ProductCard with swatches
- `/app/frontend/src/pages/Home.js` - Color swatches on product cards (lines 290-302)

**APIs:**
- `GET /api/admin/categories` - Get all categories with display order
- `POST /api/admin/categories` - Create new category
- `PUT /api/admin/categories/{id}` - Update category
- `DELETE /api/admin/categories/{id}` - Delete category
- `PUT /api/admin/categories/reorder` - Reorder categories (FIXED route order)
- `GET /api/categories` - Public: active categories
- `GET /api/products?category=X` - Filter by category (multi-category support)

---

## Admin Panel Navigation (Updated)
1. Dashboard - Analytics & KPIs
2. Products - Product management (with Category Management sub-panel)
3. Orders - Order management
4. Returns - Returns processing
5. Coupons - Discount codes
6. Delivery - Delivery partners
7. Expenses - Expense Management & P/L
8. Homepage - Homepage CMS
9. CMS - Content management
10. Branding - Logo, Favicon, Colors
11. **Typography** - Font control
12. Security - Password, Admin Users, Activity Logs
13. Settings - Store settings, Announcements, etc.

---

## Testing Status
- **Backend:** 102/102 tests passed (iterations 10-15)
- **Frontend:** All UI components verified working
- **Test Files:** 
  - `/app/tests/test_typography_panel.py` (15 tests)
  - `/app/tests/test_global_search_lazy_image.py`
  - `/app/tests/test_multi_category_color_variants.py` (15 tests)

---

## Pending Tasks

### P1 - Backend Refactoring
**Status:** Structure created, migration needed
- Router directory exists: `/app/backend/routers/`
- Files created but not active: `admin/typography.py`, `public/typography.py`
- **Action Required:** Migrate endpoints from server.py (4700+ lines) to modular routers

### P2 - Deployment
- User has 51 credits reserved
- Ready for deployment after refactoring

---

## Credentials
- Admin Password: `Mayuronkarstore@9`
