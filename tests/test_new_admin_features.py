"""
Test suite for new Admin Panel features:
- Expense Management with custom categories and P/L tracking
- Copyright Settings
- Grid View Presets
- Header Size Adjuster
- Announcement Bar Settings
"""

import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"


class TestAdminAuth:
    """Admin authentication tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def auth_headers(self, admin_token):
        """Get auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}


class TestExpenseManagement(TestAdminAuth):
    """Expense Management feature tests"""
    
    def test_get_expense_categories(self, auth_headers):
        """GET /api/admin/expense-categories - Returns expense categories"""
        response = requests.get(f"{BASE_URL}/api/admin/expense-categories", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Should have default categories
        assert len(data) > 0
        # Check category structure
        if data:
            cat = data[0]
            assert "id" in cat
            assert "name" in cat
        print(f"✓ Found {len(data)} expense categories")
    
    def test_create_expense_category(self, auth_headers):
        """POST /api/admin/expense-categories - Creates new category"""
        new_cat = {
            "name": "TEST_Marketing",
            "description": "Marketing and advertising expenses"
        }
        response = requests.post(f"{BASE_URL}/api/admin/expense-categories", json=new_cat, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["name"] == "TEST_Marketing"
        print(f"✓ Created expense category: {data['id']}")
        return data["id"]
    
    def test_delete_expense_category(self, auth_headers):
        """DELETE /api/admin/expense-categories/{id} - Deletes category"""
        # First create a category to delete
        new_cat = {"name": "TEST_ToDelete", "description": "Will be deleted"}
        create_resp = requests.post(f"{BASE_URL}/api/admin/expense-categories", json=new_cat, headers=auth_headers)
        assert create_resp.status_code == 200
        cat_id = create_resp.json()["id"]
        
        # Delete it
        response = requests.delete(f"{BASE_URL}/api/admin/expense-categories/{cat_id}", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Deleted expense category: {cat_id}")
    
    def test_get_expenses(self, auth_headers):
        """GET /api/admin/expenses - Returns expenses for month/year"""
        current_month = datetime.now().month
        current_year = datetime.now().year
        response = requests.get(
            f"{BASE_URL}/api/admin/expenses?month={current_month}&year={current_year}",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Found {len(data)} expenses for {current_month}/{current_year}")
    
    def test_create_expense(self, auth_headers):
        """POST /api/admin/expenses - Creates new expense"""
        # Get a category first
        cats_resp = requests.get(f"{BASE_URL}/api/admin/expense-categories", headers=auth_headers)
        cats = cats_resp.json()
        cat_id = cats[0]["id"] if cats else "exp_cat_1"
        cat_name = cats[0]["name"] if cats else "Shipping"
        
        new_expense = {
            "category_id": cat_id,
            "category_name": cat_name,
            "amount": 1500,
            "notes": "TEST expense entry",
            "month": datetime.now().month,
            "year": datetime.now().year
        }
        response = requests.post(f"{BASE_URL}/api/admin/expenses", json=new_expense, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["amount"] == 1500
        print(f"✓ Created expense: {data['id']} - ₹{data['amount']}")
        return data["id"]
    
    def test_delete_expense(self, auth_headers):
        """DELETE /api/admin/expenses/{id} - Deletes expense"""
        # Create expense to delete
        cats_resp = requests.get(f"{BASE_URL}/api/admin/expense-categories", headers=auth_headers)
        cats = cats_resp.json()
        cat_id = cats[0]["id"] if cats else "exp_cat_1"
        
        new_expense = {
            "category_id": cat_id,
            "category_name": "Test",
            "amount": 100,
            "notes": "TEST to delete",
            "month": datetime.now().month,
            "year": datetime.now().year
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/expenses", json=new_expense, headers=auth_headers)
        exp_id = create_resp.json()["id"]
        
        # Delete it
        response = requests.delete(f"{BASE_URL}/api/admin/expenses/{exp_id}", headers=auth_headers)
        assert response.status_code == 200
        print(f"✓ Deleted expense: {exp_id}")
    
    def test_get_profit_loss(self, auth_headers):
        """GET /api/admin/profit-loss - Returns P/L summary"""
        current_month = datetime.now().month
        current_year = datetime.now().year
        response = requests.get(
            f"{BASE_URL}/api/admin/profit-loss?month={current_month}&year={current_year}",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        # Check P/L structure
        assert "gross_revenue" in data
        assert "net_revenue" in data
        assert "total_expenses" in data
        assert "net_profit" in data
        assert "is_profit" in data
        print(f"✓ P/L Summary: Revenue ₹{data['gross_revenue']}, Expenses ₹{data['total_expenses']}, Net ₹{data['net_profit']}")


class TestCopyrightSettings(TestAdminAuth):
    """Copyright Settings feature tests"""
    
    def test_get_copyright_settings(self, auth_headers):
        """GET /api/admin/copyright-settings - Returns copyright settings"""
        response = requests.get(f"{BASE_URL}/api/admin/copyright-settings", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "enabled" in data
        assert "brand_name" in data
        print(f"✓ Copyright settings: enabled={data.get('enabled')}, brand={data.get('brand_name')}")
    
    def test_update_copyright_settings(self, auth_headers):
        """PUT /api/admin/copyright-settings - Updates copyright settings"""
        settings = {
            "enabled": True,
            "year_mode": "auto",
            "brand_name": "THE DHEET CLUB",
            "show_all_rights": True,
            "custom_text": ""
        }
        response = requests.put(f"{BASE_URL}/api/admin/copyright-settings", json=settings, headers=auth_headers)
        assert response.status_code == 200
        print("✓ Copyright settings updated")
    
    def test_get_public_copyright(self):
        """GET /api/copyright - Returns public copyright text"""
        response = requests.get(f"{BASE_URL}/api/copyright")
        assert response.status_code == 200
        data = response.json()
        assert "text" in data
        print(f"✓ Public copyright: {data.get('text')}")


class TestGridSettings(TestAdminAuth):
    """Grid View Presets feature tests"""
    
    def test_get_grid_settings(self, auth_headers):
        """GET /api/admin/grid-settings - Returns grid settings"""
        response = requests.get(f"{BASE_URL}/api/admin/grid-settings", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "presets" in data
        assert "active_preset_desktop" in data
        assert "active_preset_tablet" in data
        assert "active_preset_mobile" in data
        print(f"✓ Grid settings: desktop={data.get('active_preset_desktop')}, tablet={data.get('active_preset_tablet')}, mobile={data.get('active_preset_mobile')}")
    
    def test_update_grid_settings(self, auth_headers):
        """PUT /api/admin/grid-settings - Updates grid settings"""
        settings = {
            "active_preset_desktop": "standard",
            "active_preset_tablet": "compact",
            "active_preset_mobile": "minimal",
            "presets": {
                "minimal": {"columns_desktop": 2, "columns_tablet": 2, "columns_mobile": 1, "gap": 16, "image_ratio": "3:4"},
                "compact": {"columns_desktop": 3, "columns_tablet": 2, "columns_mobile": 2, "gap": 12, "image_ratio": "3:4"},
                "standard": {"columns_desktop": 4, "columns_tablet": 3, "columns_mobile": 2, "gap": 16, "image_ratio": "3:4"},
                "spacious": {"columns_desktop": 3, "columns_tablet": 2, "columns_mobile": 1, "gap": 24, "image_ratio": "4:5"}
            }
        }
        response = requests.put(f"{BASE_URL}/api/admin/grid-settings", json=settings, headers=auth_headers)
        assert response.status_code == 200
        print("✓ Grid settings updated")
    
    def test_get_public_grid_settings(self):
        """GET /api/grid-settings - Returns public grid settings"""
        response = requests.get(f"{BASE_URL}/api/grid-settings")
        assert response.status_code == 200
        data = response.json()
        assert "presets" in data or "active_preset_desktop" in data
        print(f"✓ Public grid settings retrieved")


class TestHeaderSettings(TestAdminAuth):
    """Header Size Adjuster feature tests"""
    
    def test_get_header_settings(self, auth_headers):
        """GET /api/admin/header-settings - Returns header settings"""
        response = requests.get(f"{BASE_URL}/api/admin/header-settings", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "height_desktop" in data
        assert "height_mobile" in data
        assert "logo_max_height_desktop" in data
        print(f"✓ Header settings: desktop height={data.get('height_desktop')}px, mobile height={data.get('height_mobile')}px")
    
    def test_update_header_settings(self, auth_headers):
        """PUT /api/admin/header-settings - Updates header settings"""
        settings = {
            "height_desktop": 70,
            "height_mobile": 60,
            "logo_max_height_desktop": 40,
            "logo_max_height_mobile": 32,
            "padding_x_desktop": 32,
            "padding_x_mobile": 16,
            "sticky": True,
            "transparent_on_home": False,
            "background_color": "#0E0E0E",
            "text_color": "#EDE9E2"
        }
        response = requests.put(f"{BASE_URL}/api/admin/header-settings", json=settings, headers=auth_headers)
        assert response.status_code == 200
        print("✓ Header settings updated")
    
    def test_get_public_header_settings(self):
        """GET /api/header-settings - Returns public header settings"""
        response = requests.get(f"{BASE_URL}/api/header-settings")
        assert response.status_code == 200
        data = response.json()
        assert "height_desktop" in data or "sticky" in data
        print(f"✓ Public header settings retrieved")


class TestAnnouncementSettings(TestAdminAuth):
    """Announcement Bar Settings feature tests"""
    
    def test_get_announcement_settings(self, auth_headers):
        """GET /api/admin/announcement-settings - Returns announcement settings"""
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "enabled" in data
        assert "messages" in data
        print(f"✓ Announcement settings: enabled={data.get('enabled')}, messages={len(data.get('messages', []))}")
    
    def test_update_announcement_settings(self, auth_headers):
        """PUT /api/admin/announcement-settings - Updates announcement settings"""
        settings = {
            "enabled": True,
            "messages": [
                {"id": "ann_1", "text": "Free shipping on orders above ₹999", "link": "/shop", "is_active": True},
                {"id": "ann_2", "text": "New collection dropping soon!", "link": "", "is_active": True}
            ],
            "background_color": "#0E0E0E",
            "text_color": "#EDE9E2",
            "auto_scroll": True,
            "scroll_speed": 5
        }
        response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", json=settings, headers=auth_headers)
        assert response.status_code == 200
        print("✓ Announcement settings updated")
    
    def test_get_public_announcement(self):
        """GET /api/announcement - Returns public announcement"""
        response = requests.get(f"{BASE_URL}/api/announcement")
        assert response.status_code == 200
        data = response.json()
        # Should return announcement data or empty if disabled
        print(f"✓ Public announcement: enabled={data.get('enabled', False)}")


class TestUnauthorizedAccess:
    """Test that admin endpoints require authentication"""
    
    def test_expense_categories_unauthorized(self):
        """GET /api/admin/expense-categories - Returns 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/admin/expense-categories")
        assert response.status_code == 401
        print("✓ Expense categories requires auth")
    
    def test_copyright_settings_unauthorized(self):
        """GET /api/admin/copyright-settings - Returns 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/admin/copyright-settings")
        assert response.status_code == 401
        print("✓ Copyright settings requires auth")
    
    def test_grid_settings_unauthorized(self):
        """GET /api/admin/grid-settings - Returns 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/admin/grid-settings")
        assert response.status_code == 401
        print("✓ Grid settings requires auth")
    
    def test_header_settings_unauthorized(self):
        """GET /api/admin/header-settings - Returns 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/admin/header-settings")
        assert response.status_code == 401
        print("✓ Header settings requires auth")
    
    def test_announcement_settings_unauthorized(self):
        """GET /api/admin/announcement-settings - Returns 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings")
        assert response.status_code == 401
        print("✓ Announcement settings requires auth")


class TestCleanup(TestAdminAuth):
    """Cleanup test data"""
    
    def test_cleanup_test_categories(self, auth_headers):
        """Clean up TEST_ prefixed expense categories"""
        response = requests.get(f"{BASE_URL}/api/admin/expense-categories", headers=auth_headers)
        if response.status_code == 200:
            cats = response.json()
            for cat in cats:
                if cat.get("name", "").startswith("TEST_"):
                    requests.delete(f"{BASE_URL}/api/admin/expense-categories/{cat['id']}", headers=auth_headers)
                    print(f"  Cleaned up category: {cat['name']}")
        print("✓ Cleanup complete")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
