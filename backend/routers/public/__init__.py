"""
Public routers package
Non-authenticated endpoints accessible to all users
"""
from fastapi import APIRouter
from .typography import router as typography_router
from ..deps import db

# Create main public router
public_router = APIRouter()

# Include sub-routers
public_router.include_router(typography_router)

@public_router.get("/homepage")
async def get_public_homepage():
    """Get homepage sections for public frontend"""
    sections = await db.homepage_sections.find({"enabled": True}, {"_id": 0}).sort("order", 1).to_list(100)
    if not sections:
        # Import default sections
        from ..admin.homepage import get_default_homepage_sections
        return get_default_homepage_sections()
    return sections
