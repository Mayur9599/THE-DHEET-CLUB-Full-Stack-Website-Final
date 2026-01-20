"""
Shared dependencies and utilities for all routers
"""
from fastapi import Depends, HTTPException, Header
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
from typing import Optional, Dict, Any
import os
import jwt

# MongoDB connection
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "dheet_club")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# JWT Configuration
JWT_SECRET = os.environ.get("JWT_SECRET", "dheet-club-secret-key-2024")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "dheet_admin_2024")

async def get_current_user(authorization: str = Header(None)) -> Optional[dict]:
    """Verify JWT token and return user"""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("user_id")
        if user_id:
            user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
            return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        pass
    return None

async def get_admin_user(authorization: str = Header(None)) -> dict:
    """Verify admin JWT token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        
        # Check if it's a sub-admin user
        if "user_id" in payload:
            user = await db.admin_users.find_one({"id": payload["user_id"]}, {"_id": 0})
            if user and user.get("is_active", True):
                return user
        
        # Check for super admin (legacy support)
        if payload.get("role") in ["admin", "super_admin", "manager", "editor", "viewer"]:
            return {"email": "super_admin", "role": payload.get("role", "super_admin")}
        
        raise HTTPException(status_code=401, detail="Invalid admin token")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def log_admin_activity(admin_email: str, action: str, details: str = ""):
    """Log admin activity"""
    await db.activity_logs.insert_one({
        "admin_email": admin_email,
        "action": action,
        "details": details,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ip_address": ""
    })

def serialize_doc(doc: dict) -> dict:
    """Remove MongoDB _id from document"""
    if doc and "_id" in doc:
        del doc["_id"]
    return doc
