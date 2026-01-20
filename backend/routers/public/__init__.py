"""
Public routers package
"""
from fastapi import APIRouter
from ..deps import db

public_router = APIRouter()

@public_router.get("/homepage")
async def get_public_homepage():
    """Get homepage sections for public frontend"""
    sections = await db.homepage_sections.find({"enabled": True}, {"_id": 0}).sort("order", 1).to_list(100)
    if not sections:
        # Import default sections
        from ..admin.homepage import get_default_homepage_sections
        return get_default_homepage_sections()
    return sections
