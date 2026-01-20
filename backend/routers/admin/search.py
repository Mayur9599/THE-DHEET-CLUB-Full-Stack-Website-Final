"""
Global Admin Search Router
Provides comprehensive search across all admin features, settings, and data
"""
from fastapi import APIRouter, Depends, Query
from typing import Dict, Any, List, Optional
import re

from ..deps import db, get_admin_user

router = APIRouter(prefix="/admin/global-search", tags=["Global Search"])

def fuzzy_match(query: str, text: str) -> bool:
    """Check if query matches text with fuzzy matching"""
    if not query or not text:
        return False
    query = query.lower()
    text = str(text).lower()
    
    # Direct match
    if query in text:
        return True
    
    # Fuzzy match - allow for typos (1-2 char difference)
    if len(query) >= 3:
        for i in range(len(text) - len(query) + 1):
            substring = text[i:i + len(query)]
            diff = sum(1 for a, b in zip(query, substring) if a != b)
            if diff <= 1:  # Allow 1 character difference
                return True
    
    return False

def highlight_match(text: str, query: str) -> str:
    """Add highlight markers around matched text"""
    if not query or not text:
        return str(text)
    pattern = re.compile(f'({re.escape(query)})', re.IGNORECASE)
    return pattern.sub(r'**\1**', str(text))

def search_in_dict(obj: Dict, query: str, path: str = "") -> List[Dict]:
    """Recursively search in dictionary and return matches with paths"""
    results = []
    
    for key, value in obj.items():
        current_path = f"{path}.{key}" if path else key
        
        if isinstance(value, dict):
            results.extend(search_in_dict(value, query, current_path))
        elif isinstance(value, list):
            for idx, item in enumerate(value):
                if isinstance(item, dict):
                    results.extend(search_in_dict(item, query, f"{current_path}[{idx}]"))
                elif fuzzy_match(query, str(item)):
                    results.append({
                        "field": current_path,
                        "value": item,
                        "matched": highlight_match(str(item), query)
                    })
        else:
            if fuzzy_match(query, str(value)) or fuzzy_match(query, key):
                results.append({
                    "field": current_path,
                    "value": value,
                    "matched": highlight_match(str(value), query)
                })
    
    return results

@router.get("")
async def global_search(
    q: str = Query(..., min_length=2, description="Search query"),
    admin: dict = Depends(get_admin_user)
):
    """
    Global search across all admin features
    Returns grouped results with deep-links
    """
    query = q.strip().lower()
    results = {
        "query": q,
        "total": 0,
        "categories": {}
    }
    
    # Search Homepage Sections
    homepage_sections = await db.homepage_sections.find({}, {"_id": 0}).to_list(100)
    section_matches = []
    for section in homepage_sections:
        matches = search_in_dict(section, query)
        if matches or fuzzy_match(query, section.get("name", "")):
            section_matches.append({
                "id": section.get("id"),
                "name": section.get("name"),
                "type": section.get("type"),
                "matches": matches[:5],  # Limit matches per item
                "deep_link": f"/admin?tab=homepage&section={section.get('id')}",
                "category": "Homepage Sections"
            })
    if section_matches:
        results["categories"]["Homepage Sections"] = section_matches
    
    # Search Products
    products = await db.products.find({}, {"_id": 0}).to_list(500)
    product_matches = []
    for product in products:
        if (fuzzy_match(query, product.get("name", "")) or 
            fuzzy_match(query, product.get("description", "")) or
            fuzzy_match(query, product.get("collection", "")) or
            fuzzy_match(query, product.get("category", ""))):
            product_matches.append({
                "id": product.get("id"),
                "name": product.get("name"),
                "collection": product.get("collection"),
                "price": product.get("price"),
                "deep_link": f"/admin?tab=products&product={product.get('id')}",
                "category": "Products"
            })
    if product_matches:
        results["categories"]["Products"] = product_matches[:20]  # Limit results
    
    # Search Orders
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    order_matches = []
    for order in orders:
        if (fuzzy_match(query, order.get("id", "")) or 
            fuzzy_match(query, order.get("customer_email", "")) or
            fuzzy_match(query, order.get("customer_name", "")) or
            fuzzy_match(query, order.get("customer_phone", ""))):
            order_matches.append({
                "id": order.get("id"),
                "customer": order.get("customer_name") or order.get("customer_email"),
                "total": order.get("total"),
                "status": order.get("status"),
                "deep_link": f"/admin?tab=orders&order={order.get('id')}",
                "category": "Orders"
            })
    if order_matches:
        results["categories"]["Orders"] = order_matches[:20]
    
    # Search Settings
    settings_results = []
    
    # Brand Settings
    brand_settings = await db.settings.find_one({"type": "brand"}, {"_id": 0})
    if brand_settings:
        matches = search_in_dict(brand_settings, query)
        if matches:
            settings_results.append({
                "name": "Brand Settings",
                "matches": matches[:5],
                "deep_link": "/admin?tab=settings&section=brand",
                "category": "Settings"
            })
    
    # Store Settings
    store_settings = await db.settings.find_one({"type": "store"}, {"_id": 0})
    if store_settings:
        matches = search_in_dict(store_settings, query)
        if matches:
            settings_results.append({
                "name": "Store Settings",
                "matches": matches[:5],
                "deep_link": "/admin?tab=settings&section=store",
                "category": "Settings"
            })
    
    # Payment Settings
    payment_settings = await db.settings.find_one({"type": "payment"}, {"_id": 0})
    if payment_settings:
        matches = search_in_dict(payment_settings, query)
        if matches:
            settings_results.append({
                "name": "Payment Settings",
                "matches": matches[:5],
                "deep_link": "/admin?tab=settings&section=payment",
                "category": "Settings"
            })
    
    # Header Settings
    header_settings = await db.settings.find_one({"type": "header"}, {"_id": 0})
    if header_settings:
        matches = search_in_dict(header_settings, query)
        if matches:
            settings_results.append({
                "name": "Header Settings",
                "matches": matches[:5],
                "deep_link": "/admin?tab=settings&section=header",
                "category": "Settings"
            })
    
    # Announcement Settings
    announcement_settings = await db.settings.find_one({"type": "announcement"}, {"_id": 0})
    if announcement_settings:
        matches = search_in_dict(announcement_settings, query)
        if matches or fuzzy_match(query, "announcement") or fuzzy_match(query, "banner"):
            settings_results.append({
                "name": "Announcement Bar",
                "matches": matches[:5] if matches else [{"field": "type", "value": "announcement"}],
                "deep_link": "/admin?tab=settings&section=announcements",
                "category": "Settings"
            })
    
    # Copyright Settings
    copyright_settings = await db.settings.find_one({"type": "copyright"}, {"_id": 0})
    if copyright_settings:
        matches = search_in_dict(copyright_settings, query)
        if matches or fuzzy_match(query, "copyright") or fuzzy_match(query, "footer"):
            settings_results.append({
                "name": "Copyright Settings",
                "matches": matches[:5] if matches else [{"field": "type", "value": "copyright"}],
                "deep_link": "/admin?tab=settings&section=copyright",
                "category": "Settings"
            })
    
    # Grid Settings
    grid_settings = await db.settings.find_one({"type": "grid"}, {"_id": 0})
    if grid_settings:
        matches = search_in_dict(grid_settings, query)
        if matches or fuzzy_match(query, "grid") or fuzzy_match(query, "layout") or fuzzy_match(query, "columns"):
            settings_results.append({
                "name": "Grid Settings",
                "matches": matches[:5] if matches else [{"field": "type", "value": "grid"}],
                "deep_link": "/admin?tab=settings&section=grid",
                "category": "Settings"
            })
    
    # Logo Settings
    logo_settings = await db.settings.find_one({"type": "logo"}, {"_id": 0})
    if logo_settings:
        matches = search_in_dict(logo_settings, query)
        if matches or fuzzy_match(query, "logo") or fuzzy_match(query, "branding"):
            settings_results.append({
                "name": "Logo Settings",
                "matches": matches[:5] if matches else [{"field": "type", "value": "logo"}],
                "deep_link": "/admin?tab=branding",
                "category": "Settings"
            })
    
    # Favicon Settings
    favicon_settings = await db.settings.find_one({"type": "favicon"}, {"_id": 0})
    if favicon_settings:
        matches = search_in_dict(favicon_settings, query)
        if matches or fuzzy_match(query, "favicon") or fuzzy_match(query, "icon"):
            settings_results.append({
                "name": "Favicon Settings",
                "matches": matches[:5] if matches else [{"field": "type", "value": "favicon"}],
                "deep_link": "/admin?tab=branding",
                "category": "Settings"
            })
    
    if settings_results:
        results["categories"]["Settings"] = settings_results
    
    # Search Categories
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    category_matches = []
    for cat in categories:
        if fuzzy_match(query, cat.get("name", "")) or fuzzy_match(query, cat.get("slug", "")):
            category_matches.append({
                "id": cat.get("id"),
                "name": cat.get("name"),
                "deep_link": f"/admin?tab=products&category={cat.get('id')}",
                "category": "Categories"
            })
    if category_matches:
        results["categories"]["Categories"] = category_matches
    
    # Search Collections
    collections = await db.collections.find({}, {"_id": 0}).to_list(100)
    collection_matches = []
    for col in collections:
        if fuzzy_match(query, col.get("name", "")) or fuzzy_match(query, col.get("slug", "")):
            collection_matches.append({
                "id": col.get("id"),
                "name": col.get("name"),
                "deep_link": f"/admin?tab=products&collection={col.get('id')}",
                "category": "Collections"
            })
    if collection_matches:
        results["categories"]["Collections"] = collection_matches
    
    # Search Coupons
    coupons = await db.coupons.find({}, {"_id": 0}).to_list(100)
    coupon_matches = []
    for coupon in coupons:
        if fuzzy_match(query, coupon.get("code", "")) or fuzzy_match(query, coupon.get("description", "")):
            coupon_matches.append({
                "id": coupon.get("id"),
                "code": coupon.get("code"),
                "discount": f"{coupon.get('discount_value')}{coupon.get('discount_type', '%')}",
                "deep_link": f"/admin?tab=coupons&coupon={coupon.get('id')}",
                "category": "Coupons"
            })
    if coupon_matches:
        results["categories"]["Coupons"] = coupon_matches
    
    # Search Delivery Partners
    delivery_partners = await db.delivery_partners.find({}, {"_id": 0}).to_list(50)
    delivery_matches = []
    for partner in delivery_partners:
        if fuzzy_match(query, partner.get("name", "")) or fuzzy_match(query, partner.get("contact_email", "")):
            delivery_matches.append({
                "id": partner.get("id"),
                "name": partner.get("name"),
                "deep_link": f"/admin?tab=delivery&partner={partner.get('id')}",
                "category": "Delivery Partners"
            })
    if delivery_matches:
        results["categories"]["Delivery Partners"] = delivery_matches
    
    # Search Expense Categories
    expense_categories = await db.expense_categories.find({}, {"_id": 0}).to_list(50)
    expense_matches = []
    for exp in expense_categories:
        if fuzzy_match(query, exp.get("name", "")) or fuzzy_match(query, exp.get("description", "")):
            expense_matches.append({
                "id": exp.get("id"),
                "name": exp.get("name"),
                "deep_link": "/admin?tab=expenses",
                "category": "Expense Categories"
            })
    if expense_matches:
        results["categories"]["Expense Categories"] = expense_matches
    
    # Search CMS Pages
    cms_pages = await db.cms_pages.find({}, {"_id": 0}).to_list(50)
    cms_matches = []
    for page in cms_pages:
        if (fuzzy_match(query, page.get("title", "")) or 
            fuzzy_match(query, page.get("slug", "")) or
            fuzzy_match(query, page.get("content", ""))):
            cms_matches.append({
                "id": page.get("id"),
                "title": page.get("title"),
                "slug": page.get("slug"),
                "deep_link": f"/admin?tab=cms&page={page.get('id')}",
                "category": "CMS Pages"
            })
    if cms_matches:
        results["categories"]["CMS Pages"] = cms_matches
    
    # Search Admin Users
    admin_users = await db.admin_users.find({}, {"_id": 0, "password": 0}).to_list(50)
    user_matches = []
    for user in admin_users:
        if fuzzy_match(query, user.get("email", "")) or fuzzy_match(query, user.get("name", "")):
            user_matches.append({
                "id": user.get("id"),
                "name": user.get("name") or user.get("email"),
                "role": user.get("role"),
                "deep_link": f"/admin?tab=security&user={user.get('id')}",
                "category": "Admin Users"
            })
    if user_matches:
        results["categories"]["Admin Users"] = user_matches
    
    # Search Page/Feature names (static)
    admin_pages = [
        {"name": "Dashboard", "keywords": ["dashboard", "stats", "analytics", "overview"], "deep_link": "/admin?tab=dashboard"},
        {"name": "Products", "keywords": ["products", "items", "inventory", "stock"], "deep_link": "/admin?tab=products"},
        {"name": "Orders", "keywords": ["orders", "sales", "transactions"], "deep_link": "/admin?tab=orders"},
        {"name": "Returns", "keywords": ["returns", "refunds", "exchanges"], "deep_link": "/admin?tab=returns"},
        {"name": "Coupons", "keywords": ["coupons", "discounts", "promo", "codes"], "deep_link": "/admin?tab=coupons"},
        {"name": "Delivery", "keywords": ["delivery", "shipping", "courier", "logistics"], "deep_link": "/admin?tab=delivery"},
        {"name": "Expenses", "keywords": ["expenses", "costs", "profit", "loss", "p&l"], "deep_link": "/admin?tab=expenses"},
        {"name": "Homepage", "keywords": ["homepage", "home", "landing", "hero", "banner"], "deep_link": "/admin?tab=homepage"},
        {"name": "CMS", "keywords": ["cms", "pages", "content", "blog"], "deep_link": "/admin?tab=cms"},
        {"name": "Branding", "keywords": ["branding", "logo", "favicon", "colors"], "deep_link": "/admin?tab=branding"},
        {"name": "Security", "keywords": ["security", "users", "roles", "permissions", "password"], "deep_link": "/admin?tab=security"},
        {"name": "Settings", "keywords": ["settings", "configuration", "preferences"], "deep_link": "/admin?tab=settings"},
    ]
    
    page_matches = []
    for page in admin_pages:
        if any(fuzzy_match(query, kw) for kw in page["keywords"]) or fuzzy_match(query, page["name"]):
            page_matches.append({
                "name": page["name"],
                "deep_link": page["deep_link"],
                "category": "Admin Pages"
            })
    if page_matches:
        results["categories"]["Admin Pages"] = page_matches
    
    # Calculate total results
    results["total"] = sum(len(items) for items in results["categories"].values())
    
    return results

@router.get("/suggestions")
async def search_suggestions(
    q: str = Query(..., min_length=1, description="Partial search query"),
    admin: dict = Depends(get_admin_user)
):
    """
    Get search suggestions for autocomplete
    Returns quick suggestions based on partial input
    """
    query = q.strip().lower()
    suggestions = []
    
    # Quick suggestions from common terms
    common_terms = [
        "Products", "Orders", "Settings", "Homepage", "Banner", "Hero",
        "Featured", "Bestsellers", "Coupons", "Delivery", "Expenses",
        "Logo", "Favicon", "Header", "Footer", "Announcement", "Grid",
        "Colors", "Font", "Button", "CTA", "Shop Now", "View All"
    ]
    
    for term in common_terms:
        if query in term.lower():
            suggestions.append(term)
    
    # Add product names
    products = await db.products.find(
        {"name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1}
    ).limit(5).to_list(5)
    suggestions.extend([p["name"] for p in products])
    
    # Add collection names
    collections = await db.collections.find(
        {"name": {"$regex": query, "$options": "i"}},
        {"_id": 0, "name": 1}
    ).limit(3).to_list(3)
    suggestions.extend([c["name"] for c in collections])
    
    return {"suggestions": suggestions[:10]}
