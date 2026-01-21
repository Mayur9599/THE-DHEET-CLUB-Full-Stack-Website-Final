"""
Test suite for THE DHEET CLUB Coupon Management System
Tests: Admin CRUD operations, coupon validation, cart application
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"

class TestAdminCouponCRUD:
    """Admin Coupon CRUD operations tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_admin_login(self):
        """Test admin login with correct password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        print("SUCCESS: Admin login works")
    
    def test_admin_login_invalid_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401
        print("SUCCESS: Invalid password returns 401")
    
    def test_get_coupons_list(self):
        """Test GET /api/admin/coupons returns list of coupons"""
        response = requests.get(f"{BASE_URL}/api/admin/coupons", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"SUCCESS: GET /api/admin/coupons returns {len(data)} coupons")
        
        # Check default coupons exist
        coupon_codes = [c['code'] for c in data]
        assert 'DHEET10' in coupon_codes or len(data) > 0, "Should have at least default coupons"
        print(f"SUCCESS: Coupon codes found: {coupon_codes[:5]}")
    
    def test_get_coupons_unauthorized(self):
        """Test GET /api/admin/coupons without auth returns 401/403"""
        response = requests.get(f"{BASE_URL}/api/admin/coupons")
        assert response.status_code in [401, 403]
        print("SUCCESS: Unauthorized access blocked")
    
    def test_create_coupon_percentage(self):
        """Test POST /api/admin/coupons creates percentage coupon"""
        unique_code = f"TEST{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 15,
            "min_cart_value": 500,
            "max_discount_cap": 200,
            "is_active": True,
            "description": "Test percentage coupon"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        assert response.status_code == 200, f"Create coupon failed: {response.text}"
        data = response.json()
        assert "coupon" in data
        assert data["coupon"]["code"] == unique_code
        assert data["coupon"]["discount_type"] == "percentage"
        assert data["coupon"]["discount_value"] == 15
        print(f"SUCCESS: Created percentage coupon {unique_code}")
        
        # Cleanup
        coupon_id = data["coupon"]["id"]
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_create_coupon_flat(self):
        """Test POST /api/admin/coupons creates flat discount coupon"""
        unique_code = f"FLAT{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "flat",
            "discount_value": 100,
            "min_cart_value": 1000,
            "is_active": True,
            "description": "Test flat coupon"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        assert response.status_code == 200, f"Create coupon failed: {response.text}"
        data = response.json()
        assert data["coupon"]["discount_type"] == "flat"
        assert data["coupon"]["discount_value"] == 100
        print(f"SUCCESS: Created flat coupon {unique_code}")
        
        # Cleanup
        coupon_id = data["coupon"]["id"]
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_create_coupon_duplicate_code(self):
        """Test creating coupon with duplicate code fails"""
        # First create a coupon
        unique_code = f"DUP{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 10,
            "is_active": True
        }
        
        response1 = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        assert response1.status_code == 200
        coupon_id = response1.json()["coupon"]["id"]
        
        # Try to create another with same code
        response2 = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        assert response2.status_code == 400
        print("SUCCESS: Duplicate coupon code rejected")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_update_coupon(self):
        """Test PUT /api/admin/coupons/{id} updates coupon"""
        # Create a coupon first
        unique_code = f"UPD{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 10,
            "is_active": True
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        assert create_response.status_code == 200
        coupon_id = create_response.json()["coupon"]["id"]
        
        # Update the coupon
        update_data = {
            "discount_value": 20,
            "min_cart_value": 1000,
            "description": "Updated description"
        }
        
        update_response = requests.put(f"{BASE_URL}/api/admin/coupons/{coupon_id}", json=update_data, headers=self.headers)
        assert update_response.status_code == 200
        updated = update_response.json()["coupon"]
        assert updated["discount_value"] == 20
        assert updated["min_cart_value"] == 1000
        print(f"SUCCESS: Updated coupon {unique_code}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_toggle_coupon_active_status(self):
        """Test toggling coupon is_active status"""
        # Create a coupon
        unique_code = f"TOG{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 10,
            "is_active": True
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        coupon_id = create_response.json()["coupon"]["id"]
        
        # Disable the coupon
        update_response = requests.put(f"{BASE_URL}/api/admin/coupons/{coupon_id}", json={"is_active": False}, headers=self.headers)
        assert update_response.status_code == 200
        assert update_response.json()["coupon"]["is_active"] == False
        print("SUCCESS: Coupon disabled")
        
        # Re-enable the coupon
        update_response2 = requests.put(f"{BASE_URL}/api/admin/coupons/{coupon_id}", json={"is_active": True}, headers=self.headers)
        assert update_response2.status_code == 200
        assert update_response2.json()["coupon"]["is_active"] == True
        print("SUCCESS: Coupon re-enabled")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_delete_coupon(self):
        """Test DELETE /api/admin/coupons/{id} deletes coupon"""
        # Create a coupon
        unique_code = f"DEL{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 10,
            "is_active": True
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        coupon_id = create_response.json()["coupon"]["id"]
        
        # Delete the coupon
        delete_response = requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
        assert delete_response.status_code == 200
        print(f"SUCCESS: Deleted coupon {unique_code}")
        
        # Verify it's gone by checking coupon codes
        list_response = requests.get(f"{BASE_URL}/api/admin/coupons", headers=self.headers)
        coupon_codes = [c['code'] for c in list_response.json()]
        assert unique_code not in coupon_codes
        print("SUCCESS: Coupon no longer in list")


class TestCouponValidation:
    """Test coupon validation and application"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token and ensure test coupons exist"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Ensure default coupons exist by fetching them (auto-creates if missing)
        requests.get(f"{BASE_URL}/api/admin/coupons", headers=self.headers)
    
    def test_apply_valid_percentage_coupon(self):
        """Test applying DHEET10 (10% off, min ₹500)"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "DHEET10",
            "cart_total": 1000
        })
        assert response.status_code == 200, f"Apply coupon failed: {response.text}"
        data = response.json()
        assert data["valid"] == True
        assert data["discount_amount"] == 100  # 10% of 1000
        assert data["coupon_code"] == "DHEET10"
        print(f"SUCCESS: DHEET10 applied - discount: ₹{data['discount_amount']}")
    
    def test_apply_valid_flat_coupon(self):
        """Test applying FLAT100 (₹100 off, min ₹1000)"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "FLAT100",
            "cart_total": 1500
        })
        assert response.status_code == 200, f"Apply coupon failed: {response.text}"
        data = response.json()
        assert data["valid"] == True
        assert data["discount_amount"] == 100
        print(f"SUCCESS: FLAT100 applied - discount: ₹{data['discount_amount']}")
    
    def test_apply_coupon_below_minimum(self):
        """Test coupon fails when cart below minimum"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "DHEET10",
            "cart_total": 300  # Below ₹500 minimum
        })
        assert response.status_code == 400
        assert "minimum" in response.json()["detail"].lower() or "₹500" in response.json()["detail"]
        print("SUCCESS: Coupon rejected for cart below minimum")
    
    def test_apply_invalid_coupon_code(self):
        """Test invalid coupon code returns error"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "INVALIDCODE123",
            "cart_total": 1000
        })
        assert response.status_code == 400
        assert "invalid" in response.json()["detail"].lower()
        print("SUCCESS: Invalid coupon code rejected")
    
    def test_apply_coupon_empty_code(self):
        """Test empty coupon code returns error"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "",
            "cart_total": 1000
        })
        assert response.status_code == 400
        print("SUCCESS: Empty coupon code rejected")
    
    def test_apply_disabled_coupon(self):
        """Test disabled coupon returns error"""
        # Create and disable a coupon
        unique_code = f"DIS{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 10,
            "is_active": False  # Disabled
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        coupon_id = create_response.json()["coupon"]["id"]
        
        # Try to apply disabled coupon
        apply_response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": unique_code,
            "cart_total": 1000
        })
        assert apply_response.status_code == 400
        assert "active" in apply_response.json()["detail"].lower() or "no longer" in apply_response.json()["detail"].lower()
        print("SUCCESS: Disabled coupon rejected")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_coupon_max_discount_cap(self):
        """Test percentage coupon respects max discount cap"""
        # Create coupon with max cap
        unique_code = f"CAP{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 50,  # 50%
            "max_discount_cap": 200,  # Max ₹200
            "is_active": True
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        coupon_id = create_response.json()["coupon"]["id"]
        
        # Apply to ₹1000 cart (50% would be ₹500, but capped at ₹200)
        apply_response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": unique_code,
            "cart_total": 1000
        })
        assert apply_response.status_code == 200
        data = apply_response.json()
        assert data["discount_amount"] == 200  # Capped at 200
        print(f"SUCCESS: Max discount cap applied - discount: ₹{data['discount_amount']}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)
    
    def test_coupon_case_insensitive(self):
        """Test coupon codes are case insensitive"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "dheet10",  # lowercase
            "cart_total": 1000
        })
        assert response.status_code == 200
        assert response.json()["coupon_code"] == "DHEET10"  # Returns uppercase
        print("SUCCESS: Coupon codes are case insensitive")


class TestCouponFiltering:
    """Test coupon status filtering in admin panel"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_coupons_have_status_field(self):
        """Test coupons list includes computed status field"""
        response = requests.get(f"{BASE_URL}/api/admin/coupons", headers=self.headers)
        assert response.status_code == 200
        coupons = response.json()
        
        if len(coupons) > 0:
            # Check first coupon has status field
            assert "status" in coupons[0]
            valid_statuses = ['active', 'disabled', 'scheduled', 'expired', 'exhausted']
            assert coupons[0]["status"] in valid_statuses
            print(f"SUCCESS: Coupons have status field - first coupon status: {coupons[0]['status']}")
    
    def test_coupon_analytics_endpoint(self):
        """Test coupon analytics endpoint"""
        # Create a coupon to test analytics
        unique_code = f"ANA{uuid.uuid4().hex[:6].upper()}"
        coupon_data = {
            "code": unique_code,
            "discount_type": "percentage",
            "discount_value": 10,
            "is_active": True
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=self.headers)
        assert create_response.status_code == 200
        coupon_id = create_response.json()["coupon"]["id"]
        
        # Test analytics endpoint
        analytics_response = requests.get(f"{BASE_URL}/api/admin/coupons/{coupon_id}/analytics", headers=self.headers)
        assert analytics_response.status_code == 200
        data = analytics_response.json()
        assert "coupon" in data
        assert "analytics" in data
        assert "total_uses" in data["analytics"]
        print(f"SUCCESS: Coupon analytics endpoint works - total uses: {data['analytics']['total_uses']}")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/coupons/{coupon_id}", headers=self.headers)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
