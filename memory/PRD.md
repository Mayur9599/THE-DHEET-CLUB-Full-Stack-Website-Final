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

## Admin Panel Navigation (Updated)
1. Dashboard - Analytics & KPIs
2. Products - Product management (with Category Management)
3. Orders - Order management
4. Returns - Returns processing
5. Coupons - Discount codes
6. Delivery - Delivery partners
7. Expenses - Expense Management & P/L
8. **GST & Accounting** - Invoicing, GSTR, Bank Reconciliation (NEW)
9. Homepage - Homepage CMS
10. CMS - Content management
11. Branding - Logo, Favicon, Colors
12. Typography - Font control
13. Security - Password, Admin Users, Activity Logs
14. Settings - Store settings, Announcements, etc.

---

## Pending Tasks (P0)

### Visual Banner Builder
- Form-based positioning with live preview
- Container controls (height, width, units: px/% /vh/vw)
- Text & CTA positioning (X, Y, Z axes)
- 9-point anchor selector
- Device-wise layouts (Desktop/Tablet/Mobile)

### Direct Media Upload System
- Admin uploads images/videos directly
- Device-wise media support
- Auto storage, rename, validation
- Media controls: object-fit, focal point, lazy load
- Video: autoplay (muted), loop, poster

### Smart CTA System
- CTA types: Collection, Product, Custom page, External, None
- Auto-generate internal URLs
- Device-wise visibility

### QR Discount Coupon System
- QR campaign management
- Customer-locked, single-use coupons
- Secure QR URLs: /qr-reward/{token}
- Bulk QR export (PNG/PDF)
- Usage tracking

### Centralized Branding
- Consolidate to single Branding page
- Remove duplicate APIs/DB fields

---

## Credentials
- Admin Password: `Mayuronkarstore@9`

---

## Testing Status
- Backend: 117/117 tests passed (iterations 10-15)
- Frontend: All UI components verified
- Test Reports: `/app/test_reports/iteration_15.json`
