"""
Typography Management Router
Premium Fonts & Typography Control System
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
from datetime import datetime, timezone
import uuid

from ..deps import db, get_admin_user, log_admin_activity

router = APIRouter(prefix="/admin", tags=["Typography"])

# ============= Font Library Constants =============
FONT_LIBRARY = {
    "luxury": [
        {"family": "Playfair Display", "weights": ["400", "700"], "category": "luxury", "style": "Elegant serif"},
        {"family": "Cormorant Garamond", "weights": ["400", "700"], "category": "luxury", "style": "Classic serif"}
    ],
    "minimal": [
        {"family": "Inter", "weights": ["400", "700"], "category": "minimal", "style": "Modern sans-serif"},
        {"family": "Poppins", "weights": ["400", "700"], "category": "minimal", "style": "Geometric sans-serif"},
        {"family": "DM Sans", "weights": ["400", "700"], "category": "minimal", "style": "Humanist sans-serif"}
    ],
    "streetwear": [
        {"family": "Bebas Neue", "weights": ["400"], "category": "streetwear", "style": "Bold display"},
        {"family": "Oswald", "weights": ["400", "700"], "category": "streetwear", "style": "Condensed sans-serif"},
        {"family": "Anton", "weights": ["400"], "category": "streetwear", "style": "Impact display"}
    ],
    "editorial": [
        {"family": "Libre Baskerville", "weights": ["400", "700"], "category": "editorial", "style": "Classic serif"},
        {"family": "Lora", "weights": ["400", "700"], "category": "editorial", "style": "Modern serif"}
    ],
    "clean": [
        {"family": "Work Sans", "weights": ["400", "700"], "category": "clean", "style": "Neutral sans-serif"},
        {"family": "Source Sans 3", "weights": ["400", "700"], "category": "clean", "style": "UI sans-serif"}
    ],
    "default": [
        {"family": "Syne", "weights": ["400", "500", "600", "700", "800"], "category": "default", "style": "Brand primary"},
        {"family": "Manrope", "weights": ["300", "400", "500", "600", "700", "800"], "category": "default", "style": "Brand secondary"}
    ]
}

FONT_PRESETS = {
    "luxury": {
        "name": "Luxury",
        "primary_font": "Playfair Display",
        "secondary_font": "Cormorant Garamond",
        "headings": {"family": "Playfair Display", "weight": "700", "letter_spacing": "-0.02em", "text_transform": "none"},
        "body": {"family": "Cormorant Garamond", "weight": "400", "letter_spacing": "0", "line_height": "1.6"},
        "buttons": {"family": "Cormorant Garamond", "weight": "700", "letter_spacing": "0.1em", "text_transform": "uppercase"}
    },
    "streetwear": {
        "name": "Streetwear",
        "primary_font": "Bebas Neue",
        "secondary_font": "Oswald",
        "headings": {"family": "Bebas Neue", "weight": "400", "letter_spacing": "0.05em", "text_transform": "uppercase"},
        "body": {"family": "Oswald", "weight": "400", "letter_spacing": "0", "line_height": "1.5"},
        "buttons": {"family": "Oswald", "weight": "700", "letter_spacing": "0.15em", "text_transform": "uppercase"}
    },
    "minimal": {
        "name": "Minimal",
        "primary_font": "Inter",
        "secondary_font": "DM Sans",
        "headings": {"family": "Inter", "weight": "700", "letter_spacing": "-0.02em", "text_transform": "none"},
        "body": {"family": "DM Sans", "weight": "400", "letter_spacing": "0", "line_height": "1.6"},
        "buttons": {"family": "Inter", "weight": "700", "letter_spacing": "0.05em", "text_transform": "uppercase"}
    },
    "editorial": {
        "name": "Editorial",
        "primary_font": "Libre Baskerville",
        "secondary_font": "Lora",
        "headings": {"family": "Libre Baskerville", "weight": "700", "letter_spacing": "0", "text_transform": "none"},
        "body": {"family": "Lora", "weight": "400", "letter_spacing": "0", "line_height": "1.7"},
        "buttons": {"family": "Libre Baskerville", "weight": "700", "letter_spacing": "0.05em", "text_transform": "uppercase"}
    },
    "default": {
        "name": "Default (Brand)",
        "primary_font": "Syne",
        "secondary_font": "Manrope",
        "headings": {"family": "Syne", "weight": "700", "letter_spacing": "-0.02em", "text_transform": "uppercase"},
        "body": {"family": "Manrope", "weight": "400", "letter_spacing": "0", "line_height": "1.5"},
        "buttons": {"family": "Manrope", "weight": "700", "letter_spacing": "0.2em", "text_transform": "uppercase"}
    }
}


def get_default_typography_settings():
    """Return default typography settings"""
    return {
        "type": "typography",
        "active_preset": "default",
        "primary_font": "Syne",
        "secondary_font": "Manrope",
        "sections": {
            "headings": {
                "family": "Syne",
                "weight": "700",
                "letter_spacing": "-0.02em",
                "line_height": "1.1",
                "text_transform": "uppercase",
                "size_desktop": 48,
                "size_tablet": 36,
                "size_mobile": 28
            },
            "body": {
                "family": "Manrope",
                "weight": "400",
                "letter_spacing": "0",
                "line_height": "1.5",
                "text_transform": "none",
                "size_desktop": 16,
                "size_tablet": 15,
                "size_mobile": 14
            },
            "buttons": {
                "family": "Manrope",
                "weight": "700",
                "letter_spacing": "0.2em",
                "line_height": "1",
                "text_transform": "uppercase",
                "size_desktop": 14,
                "size_tablet": 13,
                "size_mobile": 12
            },
            "navigation": {
                "family": "Manrope",
                "weight": "500",
                "letter_spacing": "0.05em",
                "line_height": "1",
                "text_transform": "uppercase",
                "size_desktop": 14,
                "size_tablet": 13,
                "size_mobile": 12
            },
            "product_title": {
                "family": "Syne",
                "weight": "700",
                "letter_spacing": "-0.01em",
                "line_height": "1.2",
                "text_transform": "uppercase",
                "size_desktop": 20,
                "size_tablet": 18,
                "size_mobile": 16
            },
            "product_price": {
                "family": "Manrope",
                "weight": "500",
                "letter_spacing": "0",
                "line_height": "1",
                "text_transform": "none",
                "size_desktop": 18,
                "size_tablet": 16,
                "size_mobile": 15
            },
            "announcement": {
                "family": "Manrope",
                "weight": "500",
                "letter_spacing": "0.1em",
                "line_height": "1",
                "text_transform": "uppercase",
                "size_desktop": 14,
                "size_tablet": 12,
                "size_mobile": 11
            },
            "banner": {
                "family": "Syne",
                "weight": "800",
                "letter_spacing": "-0.02em",
                "line_height": "0.95",
                "text_transform": "uppercase",
                "size_desktop": 72,
                "size_tablet": 48,
                "size_mobile": 32
            },
            "footer": {
                "family": "Manrope",
                "weight": "400",
                "letter_spacing": "0",
                "line_height": "1.6",
                "text_transform": "none",
                "size_desktop": 14,
                "size_tablet": 13,
                "size_mobile": 12
            }
        },
        "custom_fonts": []
    }


# ============= Typography API Endpoints =============

@router.get("/typography")
async def get_typography_settings(admin: dict = Depends(get_admin_user)):
    """Get typography settings"""
    settings = await db.settings.find_one({"type": "typography"}, {"_id": 0})
    if not settings:
        settings = get_default_typography_settings()
    return settings


@router.put("/typography")
async def update_typography_settings(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Update typography settings"""
    data["type"] = "typography"
    await db.settings.update_one({"type": "typography"}, {"$set": data}, upsert=True)
    await log_admin_activity(admin.get("email", "super_admin"), "typography_updated", "Typography settings updated")
    return {"message": "Typography settings updated"}


@router.get("/font-library")
async def get_font_library(admin: dict = Depends(get_admin_user)):
    """Get available fonts library"""
    custom_fonts = await db.custom_fonts.find({}, {"_id": 0}).to_list(50)
    library = {**FONT_LIBRARY}
    if custom_fonts:
        library["custom"] = custom_fonts
    return library


@router.get("/font-presets")
async def get_font_presets(admin: dict = Depends(get_admin_user)):
    """Get font presets"""
    custom_presets = await db.font_presets.find({}, {"_id": 0}).to_list(20)
    presets = {**FONT_PRESETS}
    for preset in custom_presets:
        presets[preset.get("id", preset.get("name", "").lower())] = preset
    return presets


@router.post("/font-presets")
async def create_font_preset(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Create custom font preset"""
    preset_id = f"custom_{uuid.uuid4().hex[:8]}"
    data["id"] = preset_id
    data["is_custom"] = True
    await db.font_presets.insert_one({**data})
    await log_admin_activity(admin.get("email", "super_admin"), "font_preset_created", f"Created preset: {data.get('name')}")
    return {"message": "Preset created", "id": preset_id}


@router.post("/custom-fonts")
async def upload_custom_font(data: Dict[str, Any], admin: dict = Depends(get_admin_user)):
    """Upload custom font"""
    font_id = f"font_{uuid.uuid4().hex[:8]}"
    font_data = {
        "id": font_id,
        "family": data.get("family"),
        "weights": data.get("weights", ["400"]),
        "category": "custom",
        "style": data.get("style", "Custom font"),
        "files": data.get("files", {}),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.custom_fonts.insert_one({**font_data})
    await log_admin_activity(admin.get("email", "super_admin"), "custom_font_uploaded", f"Uploaded font: {font_data['family']}")
    return {"message": "Font uploaded", "id": font_id, "font": font_data}


@router.delete("/custom-fonts/{font_id}")
async def delete_custom_font(font_id: str, admin: dict = Depends(get_admin_user)):
    """Delete custom font"""
    await db.custom_fonts.delete_one({"id": font_id})
    await log_admin_activity(admin.get("email", "super_admin"), "custom_font_deleted", f"Deleted font: {font_id}")
    return {"message": "Font deleted"}
