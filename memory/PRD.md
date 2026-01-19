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

### ✅ Phase 1-6: COMPLETE (See previous PRD)

### ✅ Phase 7: Admin Security & Operations (Jan 19, 2026)

**Password Management:**
- Current password display in admin panel
- Change password with verification
- Password reset flow (token-based)

**Role-Based Access Control (RBAC):**
- 4 Admin Roles: Super Admin, Order Manager, Product Manager, Content Manager
- Create/Edit/Delete admin users
- Activate/Deactivate users
- Role-specific permissions

**Activity Logging:**
- All admin actions logged
- Login tracking
- User management audit trail
- Activity summary dashboard

**API Endpoints:**
- `GET /api/admin/current-password` - View current password
- `PUT /api/admin/change-password` - Change password
- `POST /api/admin/reset-password-request` - Request reset token
- `POST /api/admin/reset-password` - Reset with token
- `GET /api/admin/users` - List admin users
- `POST /api/admin/users` - Create admin user
- `PUT/DELETE /api/admin/users/{id}` - Update/Delete user
- `GET /api/admin/roles` - List available roles
- `GET /api/admin/activity-logs` - View activity logs
- `GET /api/admin/activity-logs/summary` - Activity summary

### ✅ GST & Margin Calculator Widget (Jan 19, 2026)
- Floating widget accessible on all admin pages
- Inputs: Cost Price, Selling Price, Shipping Cost, GST Rate
- Outputs: GST Amount, Price without GST, Gross Profit, Net Profit, Margin %, Markup %
- Collapsible and minimizable
- Clear all function

---

## Admin Panel Navigation
1. Dashboard - Analytics & KPIs
2. Products - Product management
3. Orders - Order management
4. Returns - Returns processing
5. Coupons - Discount codes
6. Delivery - Delivery partners
7. CMS - Content management (Pages, Banners, Sale, Hero SEO, Logo)
8. **Security** - Password, Admin Users, Activity Logs
9. Settings - Brand, Store, Payment, Contact, Email

---

## Key Files Updated
- `/app/backend/server.py` - Added RBAC, activity logging, password management APIs
- `/app/frontend/src/pages/AdminPanel.js` - Added SecurityTab component
- `/app/frontend/src/components/admin/GSTCalculator.js` - New floating calculator widget

---

## Credentials
- Admin Password: `Mayuronkarstore@9` (can be changed in Security tab)
