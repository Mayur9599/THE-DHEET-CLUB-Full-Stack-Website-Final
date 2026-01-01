# Product Management Guide - THE DHEET CLUB

## Quick Access to Product Data

**Product File Location:** `/app/backend/data/products.json`

This JSON file contains all your products. You can easily edit stock, prices, images, and product details.

---

## Product Structure Explained

Each product has the following fields:

```json
{
  "id": "prod_001",                    // Unique ID (don't change)
  "name": "SILENT POWER TEE",          // Product name (shown on site)
  "collection": "Drop Collection",      // Collection type
  "category": "t-shirt",               // Product category
  "fit_type": "Oversized",             // "Oversized" or "Regular Fit"
  "price": 1499,                       // Price in ₹ (rupees)
  "description": "Short description",   // Brief product description
  "fabric": "100% Premium Cotton, 220 GSM",
  "fit": "Oversized, Drop Shoulder",
  "care": "Machine wash cold",
  "philosophy": "Brand messaging",
  "sizes": ["S", "M", "L", "XL", "XXL"],
  "stock": {                           // Stock quantity per size
    "S": 15,
    "M": 20,
    "L": 25,
    "XL": 15,
    "XXL": 10
  },
  "images": [                          // Product images (2 images per product)
    "https://example.com/image1.jpg",  // Front/main image
    "https://example.com/image2.jpg"   // Back/hover image
  ],
  "featured": true,                    // Show on homepage
  "bestseller": true,                  // Show in bestsellers collection
  "newDrop": false,                    // Show as new drop
  "limited": false,                    // Show "Limited Drop" badge
  "type": "graphic"                    // "graphic" or "minimal"
}
```

---

## Common Updates

### 1. Update Stock Quantity

Find your product in the JSON file and change the stock numbers:

```json
"stock": {
  "S": 10,    // 10 pieces in size S
  "M": 15,    // 15 pieces in size M
  "L": 20,    // etc.
  "XL": 10,
  "XXL": 5
}
```

**If a size is sold out, set it to 0:**
```json
"stock": {
  "S": 0,     // Sold out - will show as unavailable
  "M": 5,
  "L": 8,
  "XL": 0,
  "XXL": 2
}
```

### 2. Change Product Images

Replace the image URLs with your new mockup photos:

```json
"images": [
  "https://your-image-hosting.com/front-mockup.jpg",
  "https://your-image-hosting.com/back-mockup.jpg"
]
```

**Image Requirements:**
- Use high-quality images (at least 1200x1600px)
- 2 images per product (front and back/detail view)
- Upload images to a hosting service first
- Use direct image URLs (must end in .jpg, .png, or .webp)

**Free Image Hosting Options:**
- Imgur.com
- Cloudinary
- ImgBB

### 3. Update Prices

Change the price field (in rupees):

```json
"price": 1599,  // New price ₹1,599
```

### 4. Add New Sizes

Add or remove sizes from the sizes array and stock object:

```json
"sizes": ["S", "M", "L", "XL", "XXL", "3XL"],  // Added 3XL
"stock": {
  "S": 10,
  "M": 15,
  "L": 20,
  "XL": 15,
  "XXL": 10,
  "3XL": 5    // Stock for new size
}
```

### 5. Mark as Limited Drop

To show "Limited Drop" badge on a product:

```json
"limited": true,
"collection": "Drop Collection"
```

### 6. Add to Bestsellers

To show in the bestsellers collection:

```json
"bestseller": true
```

### 7. Change Product Name

Simply update the name field:

```json
"name": "NEW PRODUCT NAME"
```

---

## Adding a New Product

Copy an existing product and modify all fields:

```json
{
  "id": "prod_007",                           // New unique ID
  "name": "YOUR NEW PRODUCT",
  "collection": "Graphic T-Shirts",
  "category": "t-shirt",
  "fit_type": "Oversized",
  "price": 1499,
  "description": "Your product description",
  "fabric": "100% Premium Cotton, 220 GSM",
  "fit": "Oversized, Drop Shoulder",
  "care": "Machine wash cold. Tumble dry low.",
  "philosophy": "Your brand message",
  "sizes": ["S", "M", "L", "XL", "XXL"],
  "stock": {
    "S": 15,
    "M": 20,
    "L": 25,
    "XL": 15,
    "XXL": 10
  },
  "images": [
    "https://your-mockup-front.jpg",
    "https://your-mockup-back.jpg"
  ],
  "featured": false,
  "bestseller": false,
  "newDrop": true,
  "limited": false,
  "type": "graphic"
}
```

**Important:** 
- Add a comma after the previous product's closing brace
- Make sure the ID is unique (prod_007, prod_008, etc.)

---

## Collection Types

Assign products to these collections using the `collection` field:

1. **Drop Collection** - Limited pieces
2. **Graphic T-Shirts** - Statement designs
3. **Minimal T-Shirts** - Clean, logo-less designs
4. **Oversized T-Shirts** - Boxy streetwear fits (use fit_type: "Oversized")
5. **Regular Fit T-Shirts** - Classic cuts (use fit_type: "Regular Fit")

---

## After Making Changes

1. Save the `/app/backend/data/products.json` file
2. Restart the backend:
   ```bash
   sudo supervisorctl restart backend
   ```
3. Refresh your website - changes will appear immediately

---

## Quick Reference - Collection Filters

Products are filtered automatically based on:

- **All T-Shirts**: Shows all products
- **Oversized**: `fit_type: "Oversized"`
- **Regular Fit**: `fit_type: "Regular Fit"`
- **Graphic**: `type: "graphic"`
- **Minimal**: `type: "minimal"`
- **Drop Collection**: `limited: true`
- **Bestsellers**: `bestseller: true`

---

## Product Colors

Currently, the product structure doesn't include a color field. If you want to add colors:

1. Add a `color` field to each product:
```json
"color": "Black",
"available_colors": ["Black", "White", "Grey"]
```

2. Contact the developer to add color selection to the product detail page.

For now, you can mention colors in the product name or description:
```json
"name": "SILENT POWER TEE - BLACK",
"description": "Available in Black, White, and Grey"
```

---

## Need Help?

- **File Location**: `/app/backend/data/products.json`
- **Backup First**: Always keep a backup copy before making major changes
- **JSON Validator**: Use jsonlint.com to check for syntax errors
- **Restart Command**: `sudo supervisorctl restart backend`

---

## Advanced: Bulk Stock Update Script

Create a file `/app/backend/update_stock.py`:

```python
import json

# Load products
with open('/app/backend/data/products.json', 'r') as f:
    products = json.load(f)

# Update stock for specific product
for product in products:
    if product['id'] == 'prod_001':
        product['stock'] = {
            'S': 5,
            'M': 10,
            'L': 15,
            'XL': 10,
            'XXL': 5
        }

# Save changes
with open('/app/backend/data/products.json', 'w') as f:
    json.dump(products, f, indent=2)

print("Stock updated successfully!")
```

Run with:
```bash
cd /app/backend && python update_stock.py
```

---

**Remember:** Always restart the backend after making changes!
