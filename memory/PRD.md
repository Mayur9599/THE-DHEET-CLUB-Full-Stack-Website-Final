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

---

### ✅ Phase 9: GST & Accounting System (Jan 21, 2026)

**Enhanced Business Calculator:**
- Three-tab interface: GST & Margin, Arithmetic, % Remover
- GST & Margin tab: Cost/Selling price, GST breakdown (CGST+SGST or IGST)
- Arithmetic tab: Add (+), Subtract (−), Multiply (×), Divide (÷) with safe divide
- Percentage Remover: Base = Final ÷ (1 + Percentage/100)
- Real-time calculations with decimal support (≥2 places)

**GST & Business Settings:**
- Business Details: Name, GSTIN, PAN, State, Address
- Bank Details: Account, IFSC, Branch (for invoices)
- Invoice Settings: Prefix, Numbering, HSN Code, Terms
- Financial Year configuration

**Sale Invoice Generator:**
- GST and Non-GST invoice types
- Auto invoice numbering (INV-000001)
- Customer details with GSTIN validation
- Indian state selector (all 30+ states)
- Inter-state detection (auto IGST vs CGST+SGST)
- Product line items with:
  - Size/Color variant selection
  - HSN Code (default: 6109 for T-shirts)
  - Quantity, Rate, GST Rate
  - Per-line discount
- Auto tax calculations
- A4 Print-ready invoice viewer
- Auto inventory deduction on invoice creation

**Purchase Invoices:**
- Supplier details with GSTIN
- ITC (Input Tax Credit) tracking
- Auto stock addition

**Credit Notes (Sales Returns):**
- GST reversal
- Inventory restoration
- Reference to original invoice

**Debit Notes (Purchase Returns):**
- ITC reversal
- Stock reduction

**GSTR Reports:**
- GSTR-1: B2B, B2C Large (>₹2.5L), B2C Small summaries
- GSTR-3B: Outward supplies, ITC available, Net tax payable
- Period-wise filtering (month/year)
- Export-ready formats

**Bank Reconciliation:**
- Upload CSV/Excel bank statements
- Auto-parse common Indian bank formats
- Transaction matching with invoices
- Partial/unmatched flagging

**Key Files:**
- `/app/frontend/src/components/admin/GSTCalculator.js` - Enhanced calculator
- `/app/frontend/src/components/admin/AccountingTab.js` - Full accounting module
- `/app/backend/server.py` - GST APIs (lines 4700+)

**APIs:**
- `GET/PUT /api/admin/gst-settings` - Business/GST settings
- `GET/POST /api/admin/sale-invoices` - Sale invoices CRUD
- `GET/POST /api/admin/purchase-invoices` - Purchase invoices
- `GET/POST /api/admin/credit-notes` - Credit notes
- `POST /api/admin/debit-notes` - Debit notes
- `GET /api/admin/gstr-reports/gstr1` - GSTR-1 data
- `GET /api/admin/gstr-reports/gstr3b` - GSTR-3B data
- `POST /api/admin/bank-reconciliation/upload` - Statement upload
- `GET /api/admin/bank-reconciliation/statements` - List statements
- `POST /api/admin/bank-reconciliation/match` - Match transactions

---

## Admin Panel Navigation (REFACTORED - Jan 21, 2026)
**15 tabs total - DEDUPLICATED, Single Source of Truth**

1. Dashboard - Analytics & KPIs
2. Products - Product management (with Category Management)
3. Orders - Order management
4. Returns - Returns processing
5. **Banners** - SINGLE SOURCE OF TRUTH for all banners:
   - Homepage banners, Campaign banners, Page banners, Popup banners
   - Full editor: Container, Media, Spacing, Text, CTA, Overlay, Visibility
   - Direct uploads (JPG, PNG, WEBP, SVG, MP4, WEBM)
   - Responsive settings per device (Desktop/Tablet/Mobile)
6. **Campaigns** - Discount promotions only:
   - Discount Coupons
   - QR Campaigns
   - (Visual Banners removed - use Banner Manager)
7. Delivery - Delivery partners
8. Expenses - Expense Management & P/L
9. GST & Accounting - Invoicing, GSTR, Bank Reconciliation
10. Homepage - Section ordering and layout (assigns banners from Banner Manager)
11. CMS - Content management (assigns banners from Banner Manager)
12. **Branding** - SINGLE SOURCE for all brand assets
13. Typography - Font control
14. Security - Password, Admin Users, Activity Logs
15. **Settings** - Store operations ONLY (no branding)

**Deduplication Achieved:**
- ~~Coupons tab~~ → Merged into Campaigns
- ~~Marketing tab~~ → Banner Manager is now dedicated tab
- ~~Visual Banners in Campaigns~~ → Moved to Banner Manager
- ~~Settings > Brand section~~ → Moved to Branding tab
- ~~Settings > Branding section~~ → Moved to Branding tab
- ~~Banner creation in CMS~~ → CMS now only assigns existing banners
- ~~Banner creation in Homepage~~ → Homepage now only assigns existing banners

---

## ✅ Phase 10: Visual Banner Builder & QR Campaigns (Jan 21, 2026)

### Visual Banner Builder (P0 - COMPLETE)
- **Marketing Tab**: Dedicated admin section for banner management
- **Form-based Editor** with side-by-side live preview
- **Container Controls**:
  - Height, Width, Min/Max Height settings
  - Units: px, %, vh, vw, auto
  - Background color picker
  - Device-specific layouts (Desktop/Tablet/Mobile)
- **Media System**:
  - Direct image/video upload via `/api/admin/banner-media/upload`
  - Image/Video toggle
  - Object-fit and focal point controls
  - Lazy load option
  - Video: autoplay (muted), loop, poster support
- **Text Elements**:
  - Heading & Subheading with 9-point anchor selector
  - X/Y offset controls for precise positioning
  - Font family, size, weight, color per device
  - Text transform (uppercase, lowercase, capitalize)
- **Smart CTA System**:
  - CTA Types: None, Collection, Product (Bestselling/Latest), Custom Page, External URL
  - Auto-generated internal URLs
  - Button text, colors, hover states
  - Device-specific visibility
- **APIs**:
  - `GET/POST /api/admin/banners` - Banner CRUD
  - `PUT /api/admin/banners/{id}` - Update banner
  - `DELETE /api/admin/banners/{id}` - Delete banner
  - `POST /api/admin/banner-media/upload` - Media upload
  - `GET /api/banners` - Public active banners

### QR Discount Coupon System (P1 - COMPLETE)
- **QR Campaigns Tab**: Under Coupons > QR Campaigns
- **Campaign Management**:
  - Create campaigns with discount type (% or flat)
  - Max discount cap, min cart value
  - Validity dates (from/until)
  - Auto-generate N unique codes
  - Custom code prefix (e.g., SUM123456)
- **Security Options**:
  - Single use: Each code usable once
  - Lock to first scanner: Prevents sharing
  - One per customer: One redemption per customer per campaign
  - Registration required: Must be logged in
- **Code Management**:
  - View all codes with status (Available/Locked/Redeemed)
  - Filter by status
  - Generate QR image for each code
  - Download all codes as CSV
  - Track locked-to email and redemption time
- **Public Redemption APIs**:
  - `POST /api/qr-code/scan` - Validate and lock code
  - `POST /api/qr-code/redeem` - Apply discount at checkout
- **Admin APIs**:
  - `GET/POST /api/admin/qr-campaigns` - Campaign CRUD
  - `GET /api/admin/qr-campaigns/{id}` - Campaign with codes
  - `DELETE /api/admin/qr-campaigns/{id}` - Delete campaign
  - `GET /api/admin/qr-campaigns/{id}/qr-image/{code_id}` - QR image
  - `GET /api/admin/qr-campaigns/{id}/download-all` - CSV export

### GST Accounting Enhancements (Complete)
- **Purchase Invoices**: Full UI with supplier GSTIN, ITC tracking
- **Credit Notes**: Complete with GST reversal display
- **GSTR Reports**: GSTR-1 & GSTR-3B with period selectors
- **Bank Reconciliation**: Statement upload, transaction status

---

## Pending Tasks

### Dynamic Typography Integration (P1)
- Connect Typography Panel settings to frontend components
- Apply CSS variables or context-based font styling
- Currently: TypographyPanel complete, frontend not consuming settings

### Backend Refactoring (P1)
- Break down 4700+ line `server.py` into modular routers
- Directory structure exists: `/app/backend/routers/`
- Router modules need logic migration

### Deployment (P2)
- Final deployment after feature completion

---

## Credentials
- Admin Password: `Mayuronkarstore@9`

---

## Testing Status
- Backend: 23/23 tests passed (iteration 17) for QR Campaigns & GST
- Visual Banner Builder: 9/9 backend tests passed (iteration 16)
- Frontend: All UI components verified
- Test Reports: `/app/test_reports/iteration_17.json`
