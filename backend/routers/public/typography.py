"""
Public Typography Router
Public endpoints for frontend typography loading
"""
from fastapi import APIRouter
from typing import Dict, Any

from ..deps import db

router = APIRouter(tags=["Public Typography"])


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


@router.get("/typography")
async def get_public_typography():
    """Get typography settings for frontend"""
    settings = await db.settings.find_one({"type": "typography"}, {"_id": 0, "type": 0})
    if not settings:
        settings = get_default_typography_settings()
        del settings["type"]
    return settings


@router.get("/fonts")
async def get_public_fonts():
    """Get active fonts for frontend loading"""
    settings = await db.settings.find_one({"type": "typography"}, {"_id": 0})
    if not settings:
        return {"fonts": ["Syne", "Manrope"]}
    
    # Collect unique fonts being used
    fonts = set()
    fonts.add(settings.get("primary_font", "Syne"))
    fonts.add(settings.get("secondary_font", "Manrope"))
    
    sections = settings.get("sections", {})
    for section in sections.values():
        if isinstance(section, dict) and "family" in section:
            fonts.add(section["family"])
    
    return {"fonts": list(fonts)}
