"""
Homepage CMS Management Router
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
from datetime import datetime, timezone
import uuid

from ..deps import db, get_admin_user, log_admin_activity

router = APIRouter(prefix="/admin/homepage", tags=["Homepage CMS"])

def get_default_homepage_sections():
    """Return default homepage sections structure"""
    return [
        {
            "id": "hero_banner",
            "type": "hero_banner",
            "name": "Hero Banner",
            "enabled": True,
            "order": 0,
            "settings": {
                "background_type": "image",
                "background_color": "#0E0E0E",
                "gradient_start": "#0E0E0E",
                "gradient_end": "#1a1a1a",
                "gradient_direction": "to bottom",
                "image_url": "",
                "video_url": "",
                "mobile_image_url": "",
                "overlay_color": "#000000",
                "overlay_opacity": 20,
                "height_desktop": 80,
                "height_tablet": 70,
                "height_mobile": 60,
                "padding_desktop": "80px 40px",
                "padding_tablet": "60px 30px",
                "padding_mobile": "40px 20px"
            },
            "content": {
                "heading": "Premium T-Shirts for Men",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 72,
                "heading_font_size_tablet": 48,
                "heading_font_size_mobile": 32,
                "heading_font_weight": "800",
                "heading_color": "#EDE9E2",
                "heading_alignment": "center",
                "heading_letter_spacing": "-0.02em",
                "heading_line_height": "0.95",
                "subheading": "Silent Power",
                "subheading_font_family": "Manrope",
                "subheading_font_size_desktop": 18,
                "subheading_font_size_tablet": 16,
                "subheading_font_size_mobile": 14,
                "subheading_font_weight": "400",
                "subheading_color": "#7A7A7A",
                "subheading_alignment": "center",
                "subheading_letter_spacing": "0.2em",
                "description": "",
                "description_show_desktop": True,
                "description_show_mobile": False
            },
            "button": {
                "enabled": True,
                "text": "Explore Collection",
                "link": "/shop",
                "link_type": "internal",
                "style": "filled",
                "bg_color": "#EDE9E2",
                "text_color": "#0E0E0E",
                "border_color": "#EDE9E2",
                "hover_bg_color": "#CFC6B8",
                "hover_text_color": "#0E0E0E",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "font_size": 14,
                "font_weight": "700",
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        },
        {
            "id": "featured_products",
            "type": "product_grid",
            "name": "Featured Products",
            "enabled": True,
            "order": 1,
            "settings": {
                "background_type": "solid",
                "background_color": "#EDE9E2",
                "padding_desktop": "128px 32px",
                "padding_tablet": "80px 24px",
                "padding_mobile": "64px 16px",
                "max_width": 1400
            },
            "content": {
                "heading": "Featured",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 56,
                "heading_font_size_tablet": 40,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "left",
                "subheading": "First Strike Collection",
                "subheading_color": "#7A7A7A",
                "product_source": "featured",
                "product_limit": 3,
                "columns_desktop": 3,
                "columns_tablet": 2,
                "columns_mobile": 1
            },
            "button": {
                "enabled": True,
                "text": "View All",
                "link": "/shop",
                "style": "outline",
                "bg_color": "transparent",
                "text_color": "#0E0E0E",
                "border_color": "#0E0E0E",
                "hover_bg_color": "#0E0E0E",
                "hover_text_color": "#EDE9E2",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        },
        {
            "id": "brand_statement",
            "type": "text_statement",
            "name": "Brand Statement",
            "enabled": True,
            "order": 2,
            "settings": {
                "background_type": "solid",
                "background_color": "#CFC6B8",
                "padding_desktop": "128px 32px",
                "padding_tablet": "80px 24px",
                "padding_mobile": "64px 16px"
            },
            "content": {
                "heading": "No Validation\nRequired",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 48,
                "heading_font_size_tablet": 36,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "center",
                "subheading": "Built for those who move in silence.\nStand your ground. Built different.",
                "subheading_font_family": "Manrope",
                "subheading_font_size_desktop": 20,
                "subheading_font_size_tablet": 18,
                "subheading_font_size_mobile": 16,
                "subheading_font_weight": "300",
                "subheading_color": "#7A7A7A",
                "subheading_alignment": "center"
            },
            "button": {"enabled": False}
        },
        {
            "id": "bestsellers",
            "type": "product_grid",
            "name": "Bestsellers",
            "enabled": True,
            "order": 3,
            "settings": {
                "background_type": "solid",
                "background_color": "#EDE9E2",
                "padding_desktop": "128px 32px",
                "padding_tablet": "80px 24px",
                "padding_mobile": "64px 16px",
                "max_width": 1400
            },
            "content": {
                "heading": "Bestsellers",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 56,
                "heading_font_size_tablet": 40,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "left",
                "subheading": "Most Wanted",
                "subheading_color": "#7A7A7A",
                "product_source": "bestseller",
                "product_limit": 3,
                "columns_desktop": 3,
                "columns_tablet": 2,
                "columns_mobile": 1
            },
            "button": {
                "enabled": True,
                "text": "Shop All",
                "link": "/shop",
                "style": "outline",
                "bg_color": "transparent",
                "text_color": "#0E0E0E",
                "border_color": "#0E0E0E",
                "hover_bg_color": "#0E0E0E",
                "hover_text_color": "#EDE9E2",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        },
        {
            "id": "cta_banner",
            "type": "cta_banner",
            "name": "CTA Banner",
            "enabled": True,
            "order": 4,
            "settings": {
                "background_type": "solid",
                "background_color": "#0E0E0E",
                "image_url": "",
                "overlay_color": "#000000",
                "overlay_opacity": 0,
                "padding_desktop": "96px 32px",
                "padding_tablet": "64px 24px",
                "padding_mobile": "48px 16px"
            },
            "content": {
                "heading": "Join The Club",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 40,
                "heading_font_size_tablet": 32,
                "heading_font_size_mobile": 24,
                "heading_font_weight": "700",
                "heading_color": "#EDE9E2",
                "heading_alignment": "center",
                "subheading": "Get exclusive drops & early access",
                "subheading_color": "#7A7A7A",
                "subheading_alignment": "center"
            },
            "button": {
                "enabled": True,
                "text": "Shop Now",
                "link": "/shop",
                "style": "filled",
                "bg_color": "#EDE9E2",
                "text_color": "#0E0E0E",
                "border_color": "#EDE9E2",
                "hover_bg_color": "#CFC6B8",
                "hover_text_color": "#0E0E0E",
                "border_radius": 0,
                "padding_x": 48,
                "padding_y": 20,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": True
            }
        }
    ]

@router.get("-sections")
async def get_homepage_sections(admin: dict = Depends(get_admin_user)):
    """Get all homepage sections for admin"""
    sections = await db.homepage_sections.find({}, {"_id": 0}).sort("order", 1).to_list(100)
    if not sections:
        defaults = get_default_homepage_sections()
        for section in defaults:
            await db.homepage_sections.insert_one({**section})
        return defaults
    return sections

@router.put("-sections/{section_id}")
async def update_homepage_section(section_id: str, data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update a specific homepage section"""
    data["id"] = section_id
    await db.homepage_sections.update_one({"id": section_id}, {"$set": data}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_updated", f"Updated section: {section_id}")
    return {"message": "Section updated"}

@router.post("-sections")
async def create_homepage_section(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create a new homepage section"""
    section_id = f"section_{uuid.uuid4().hex[:8]}"
    data["id"] = section_id
    highest = await db.homepage_sections.find_one(sort=[("order", -1)])
    data["order"] = (highest.get("order", 0) + 1) if highest else 0
    await db.homepage_sections.insert_one({**data})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_created", f"Created section: {data.get('name', section_id)}")
    return {"message": "Section created", "id": section_id}

@router.delete("-sections/{section_id}")
async def delete_homepage_section(section_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a homepage section"""
    await db.homepage_sections.delete_one({"id": section_id})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_section_deleted", f"Deleted section: {section_id}")
    return {"message": "Section deleted"}

@router.put("-sections-reorder")
async def reorder_homepage_sections(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Reorder homepage sections"""
    section_ids = data.get("section_ids", [])
    for idx, section_id in enumerate(section_ids):
        await db.homepage_sections.update_one({"id": section_id}, {"$set": {"order": idx}})
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_reordered", "Homepage sections reordered")
    return {"message": "Sections reordered"}

@router.post("-versions")
async def save_homepage_version(admin: dict = Depends(get_admin_user)):
    """Save current homepage as a version for rollback"""
    sections = await db.homepage_sections.find({}, {"_id": 0}).to_list(100)
    version = {
        "id": f"ver_{uuid.uuid4().hex[:8]}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin.get("email", "super_admin"),
        "sections": sections
    }
    await db.homepage_versions.insert_one({**version})
    
    # Keep only last 10 versions
    versions = await db.homepage_versions.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    if len(versions) > 10:
        for old_version in versions[10:]:
            await db.homepage_versions.delete_one({"id": old_version["id"]})
    
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_version_saved", f"Saved version: {version['id']}")
    return {"message": "Version saved", "version_id": version["id"]}

@router.get("-versions")
async def get_homepage_versions(admin: dict = Depends(get_admin_user)):
    """Get homepage version history"""
    versions = await db.homepage_versions.find({}, {"_id": 0, "sections": 0}).sort("created_at", -1).to_list(10)
    return versions

@router.post("-versions/{version_id}/restore")
async def restore_homepage_version(version_id: str, admin: dict = Depends(get_admin_user)):
    """Restore a previous homepage version"""
    version = await db.homepage_versions.find_one({"id": version_id}, {"_id": 0})
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    
    # Save current as a version before restoring
    await save_homepage_version(admin)
    
    # Delete current sections and restore
    await db.homepage_sections.delete_many({})
    for section in version.get("sections", []):
        await db.homepage_sections.insert_one({**section})
    
    await log_admin_activity(admin.get("email", "super_admin"), "homepage_restored", f"Restored to version: {version_id}")
    return {"message": "Homepage restored"}
