"""
Admin routers package
"""
from fastapi import APIRouter
from .homepage import router as homepage_router
from .search import router as search_router
from .typography import router as typography_router

# Create main admin router
admin_router = APIRouter()

# Include sub-routers
admin_router.include_router(homepage_router)
admin_router.include_router(search_router)
admin_router.include_router(typography_router)
