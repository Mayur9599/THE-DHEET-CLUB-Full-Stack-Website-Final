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

### ✅ Phase 1-9: COMPLETE (Previous phases including GST & Accounting)

---

### ✅ Phase 10: Homepage Manager - Single Source of Truth (Jan 21, 2026)

**CRITICAL CHANGE:** Consolidated all homepage and banner management into ONE system.

**What was removed:**
- ❌ Separate "Banner Manager" tab
- ❌ Separate "Banners" page
- ❌ Duplicate banner systems in CMS/Campaigns
- ❌ Hardcoded homepage sections

**What was implemented:**

**Homepage Manager (Admin → Homepage → Homepage Manager)**
The SINGLE SOURCE OF TRUTH for the entire frontend homepage.

**1. Section Management:**
- Create/edit/delete multiple homepage sections
- 7 section types: Hero Banner, Banner, Video Banner, Collection Grid, Product Grid, Text Section, CTA Banner
- Drag-and-drop reordering (up/down buttons)
- Enable/disable sections individually
- Campaign assignment per section

**2. Section Editor with Full Controls:**
- **SIZE tab:** Height, Min Height, Max Height (px/vh/%), Background Color
- **SPACING tab:** Padding (Top/Right/Bottom/Left), Margin (Top/Right/Bottom/Left)
- **MEDIA tab:** Image/Video toggle, Direct upload, Object Fit (cover/contain), X/Y Position sliders
- **OVERLAY tab:** Enable/disable, Color picker, Opacity slider, Z-Index
- **TEXT tab:** Heading & Subheading with Font Size, Weight, Color, H-Align, V-Align, X/Y Position
- **CTA tab:** Enable button, Text, Link Type (Collection/Product/External URL), Background & Text colors, X/Y Position
- **ADVANCED tab:** Section active toggle, Priority

**3. Device-Specific Overrides (MANDATORY):**
- Separate tabs for Desktop, Tablet, Mobile
- Different height/padding/margin per device
- Different media (image/video) per device
- Different text size and alignment per device
- Live preview shows device-specific dimensions

**4. Frontend Dynamic Rendering:**
- `Home.js` completely refactored
- Fetches from `/api/homepage/sections`
- `DynamicSection` component renders based on configuration
- Zero hardcoded content
- Supports both new format and legacy sections

**APIs Created:**
- `GET /api/homepage/sections` - Public endpoint, returns active sections
- `GET /api/admin/homepage/sections` - Admin endpoint, returns all sections
- `PUT /api/admin/homepage/sections` - Bulk save all sections
- `POST /api/admin/homepage/section` - Create single section
- `PUT /api/admin/homepage/section/{id}` - Update single section
- `DELETE /api/admin/homepage/section/{id}` - Delete section
- `POST /api/admin/homepage/media/upload` - Upload media (image/video)
- `GET /api/uploads/homepage/{filename}` - Serve uploaded media

**Key Files:**
- `/app/frontend/src/components/admin/HomepageManager.js` - Full-featured admin UI (~1300 lines)
- `/app/frontend/src/pages/Home.js` - Dynamic rendering (~450 lines)
- `/app/backend/server.py` - Homepage APIs (lines ~3759-3920)

**Database Collection:**
- `homepage_manager_sections` - Stores all section configurations

---

## Admin Panel Navigation (FINAL - Jan 21, 2026)
**14 tabs total - Single Source of Truth Architecture**

1. Dashboard - Analytics & KPIs
2. Products - Product management (with Category Management)
3. Orders - Order management
4. Returns - Returns processing
5. Campaigns - Discount Coupons & QR Campaigns
6. Delivery - Delivery partners
7. Expenses - Expense Management & P/L
8. GST & Accounting - Invoicing, GSTR, Bank Reconciliation
9. **Homepage** - Homepage Manager (SINGLE SOURCE for all homepage content)
10. CMS - Content management for other pages
11. **Branding** - All brand assets centralized
12. Typography - Font control
13. Security - Password, Admin Users, Activity Logs
14. **Settings** - Store operations ONLY

**Note:** No separate "Banners" tab exists. All banner/hero management is in Homepage Manager.

---

## Pending Tasks

### Dynamic Typography Integration (P1)
- Connect Typography Panel settings to frontend components
- Apply CSS variables or context-based font styling
- Currently: TypographyPanel complete, frontend not consuming settings

### Backend Refactoring (P1)
- Break down 5000+ line `server.py` into modular routers
- Directory structure exists: `/app/backend/routers/`
- Router modules need logic migration

### AdminPanel.js Cleanup (P2)
- Remove deprecated/unused components from the file
- Old SettingsTab, CouponsTab, etc. still exist as dead code

### Deployment (P2)
- Final deployment after feature completion

---

## Credentials
- Admin Password: `Mayuronkarstore@9`

---

## Testing Status
- **Iteration 20:** Homepage Manager - 11/11 pytest tests passed, 100% frontend tests passed
- **Iteration 19:** Admin refactoring - verified
- **Iteration 17-18:** QR Campaigns & GST - all tests passed
- Test Reports: `/app/test_reports/iteration_20.json`

---

## 3rd Party Integrations
- **Razorpay:** Payment processing (test keys in pod environment)
- **Google Auth:** Emergent-managed social login
- **Resend:** Email delivery (requires user API key)
- **APScheduler:** Background tasks
- **qrcode:** QR code generation

---

## Architecture Notes

**Frontend:**
- React with Tailwind CSS
- Shadcn/UI components at `/app/frontend/src/components/ui/`
- Admin Panel: `/app/frontend/src/pages/AdminPanel.js`
- Homepage: `/app/frontend/src/pages/Home.js` (fully dynamic)

**Backend:**
- FastAPI with async MongoDB (Motor)
- Monolithic `server.py` (needs refactoring)
- APIs prefixed with `/api`

**Database:**
- MongoDB with collections: `products`, `orders`, `users`, `homepage_manager_sections`, `qr_campaigns`, etc.
