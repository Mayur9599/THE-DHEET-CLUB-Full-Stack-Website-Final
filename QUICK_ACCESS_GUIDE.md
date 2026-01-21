# Quick Access Guide - THE DHEET CLUB

## 🎯 Admin Panel

**URL:** https://page-builder-117.preview.emergentagent.com/admin

### What You Can Do:
1. **Update Stock** - Change quantity for each size directly
2. **Change Prices** - Update product prices in real-time
3. **Update Images** - Add or change product mockup photos
4. **View All Products** - See complete inventory at a glance

### How to Use:
1. Visit `/admin` on your website
2. Each product shows:
   - Product image and details
   - Stock input fields for all sizes (S, M, L, XL, XXL)
   - Price input field
   - Image editor

3. To update:
   - **Stock**: Type new quantity and click outside the field
   - **Price**: Type new price and click outside the field
   - **Images**: Click "Edit Images", paste new URLs (comma separated), click Save

---

## 📦 Direct File Management

If you prefer editing the JSON file directly:

**File Location:** `/app/backend/data/products.json`

**View Full Guide:** `/app/PRODUCT_MANAGEMENT_GUIDE.md`

### Quick Changes:

**Update Stock:**
```json
"stock": {
  "S": 10,
  "M": 15,
  "L": 20,
  "XL": 10,
  "XXL": 5
}
```

**Change Images:**
```json
"images": [
  "https://your-new-image-1.jpg",
  "https://your-new-image-2.jpg"
]
```

**Update Price:**
```json
"price": 1599
```

After editing the file, restart backend:
```bash
sudo supervisorctl restart backend
```

---

## 🔐 Google Authentication

**Status:** ✅ LIVE

Users can now sign up and log in with their Google accounts!

**How it works:**
1. User clicks "Continue with Google" on login page
2. Google handles authentication
3. User is automatically logged in or registered
4. No password needed for Google users

---

## 🎨 Collections

Your shop is organized into 7 collections:

1. **All T-Shirts** - Complete catalog
2. **Oversized T-Shirts** - Streetwear fits
3. **Regular Fit T-Shirts** - Classic cuts
4. **Graphic T-Shirts** - Statement designs
5. **Minimal T-Shirts** - Clean aesthetics
6. **Drop Collection** - Limited pieces
7. **Best Sellers** - Top performers

**How to assign products to collections:**

Edit `fit_type` and `type` fields in products.json:
- Oversized collection: `"fit_type": "Oversized"`
- Regular collection: `"fit_type": "Regular Fit"`
- Graphic collection: `"type": "graphic"`
- Minimal collection: `"type": "minimal"`
- Drop collection: `"limited": true`
- Bestsellers: `"bestseller": true`

---

## 🎨 Adding New Products

### Option 1: Admin Panel (Coming Soon)
Currently supports updating existing products. Contact developer to add "Create New Product" feature.

### Option 2: Edit JSON File

1. Open `/app/backend/data/products.json`
2. Copy an existing product block
3. Modify all fields (especially ID and name)
4. Save file
5. Restart backend

**New Product Template:**
```json
{
  "id": "prod_007",
  "name": "YOUR PRODUCT NAME",
  "collection": "Graphic T-Shirts",
  "category": "t-shirt",
  "fit_type": "Oversized",
  "price": 1499,
  "description": "Product description",
  "fabric": "100% Premium Cotton, 220 GSM",
  "fit": "Oversized, Drop Shoulder",
  "care": "Machine wash cold",
  "philosophy": "Brand message",
  "sizes": ["S", "M", "L", "XL", "XXL"],
  "stock": {
    "S": 15,
    "M": 20,
    "L": 25,
    "XL": 15,
    "XXL": 10
  },
  "images": [
    "https://your-front-image.jpg",
    "https://your-back-image.jpg"
  ],
  "featured": false,
  "bestseller": false,
  "newDrop": true,
  "limited": false,
  "type": "graphic"
}
```

---

## 📸 Image Management

### Where to Host Images:

1. **Imgur.com** (Free, easy)
2. **Cloudinary** (Professional)
3. **ImgBB** (Free)

### Requirements:
- High quality (min 1200x1600px)
- 2 images per product
- Direct URL (ends in .jpg, .png, .webp)

### How to Add:
1. Upload image to hosting service
2. Copy direct image URL
3. Paste in admin panel or JSON file

---

## 🎨 Product Colors

Currently, colors are not separate variants. You can:

1. **Mention in name:** "SILENT POWER TEE - BLACK"
2. **Add in description:** "Available in Black, White, Grey"
3. **Create separate products** for each color

Want color variants? Contact developer to add color selection feature.

---

## 📊 Stock Management

### Zero Stock = Sold Out
When stock reaches 0, that size is automatically hidden from the website.

### Low Stock Alerts
Currently no automatic alerts. You can:
1. Check admin panel regularly
2. Monitor the JSON file
3. Ask developer to add stock alert emails

---

## 🔄 After Making Changes

### Admin Panel Changes:
✅ Automatic - no restart needed

### JSON File Changes:
```bash
sudo supervisorctl restart backend
```

### Changes take effect immediately after restart

---

## 🆘 Need Help?

### Common Issues:

**Product not showing?**
- Check if stock > 0 for at least one size
- Verify product is in products.json
- Restart backend if you edited JSON

**Images not loading?**
- Verify URLs are direct links
- Check if images are publicly accessible
- Try opening URL in browser

**Price/Stock not updating?**
- Click outside the input field
- Check browser console for errors
- Try refreshing the page

---

## 📱 Access Points

- **Website:** https://page-builder-117.preview.emergentagent.com
- **Admin Panel:** https://page-builder-117.preview.emergentagent.com/admin
- **Product File:** `/app/backend/data/products.json`
- **Full Guide:** `/app/PRODUCT_MANAGEMENT_GUIDE.md`

---

**Pro Tip:** Bookmark the admin panel for quick access to product management!
