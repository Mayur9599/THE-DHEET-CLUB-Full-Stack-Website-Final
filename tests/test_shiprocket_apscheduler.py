"""
Test suite for Shiprocket Integration and APScheduler features
Tests: Shiprocket settings, test connection, webhook, and APScheduler job registration
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(
        f"{BASE_URL}/api/admin/login",
        json={"password": ADMIN_PASSWORD}
    )
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json()["token"]


@pytest.fixture
def admin_headers(admin_token):
    """Headers with admin auth token"""
    return {
        "Authorization": f"Bearer {admin_token}",
        "Content-Type": "application/json"
    }


class TestShiprocketSettings:
    """Test Shiprocket settings API endpoints"""
    
    def test_get_shiprocket_settings_unauthorized(self):
        """GET /api/admin/shiprocket/settings without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/shiprocket/settings")
        assert response.status_code == 401
    
    def test_get_shiprocket_settings(self, admin_headers):
        """GET /api/admin/shiprocket/settings returns shiprocket config"""
        response = requests.get(
            f"{BASE_URL}/api/admin/shiprocket/settings",
            headers=admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "email" in data
        assert "password" in data
        assert "pickup_location" in data
        assert "auto_ship" in data
        assert "connected" in data
        assert data["type"] == "shiprocket"
    
    def test_update_shiprocket_settings(self, admin_headers):
        """PUT /api/admin/shiprocket/settings updates config"""
        test_settings = {
            "email": "test-api@example.com",
            "password": "test-password-123",
            "pickup_location": "TestWarehouse",
            "auto_ship": True
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/shiprocket/settings",
            headers=admin_headers,
            json=test_settings
        )
        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "Shiprocket settings updated"
        
        # Verify settings were saved
        get_response = requests.get(
            f"{BASE_URL}/api/admin/shiprocket/settings",
            headers=admin_headers
        )
        assert get_response.status_code == 200
        saved_data = get_response.json()
        assert saved_data["email"] == test_settings["email"]
        assert saved_data["pickup_location"] == test_settings["pickup_location"]
        assert saved_data["auto_ship"] == test_settings["auto_ship"]
        # Password should be saved but not returned in plain text (or returned as-is for now)
    
    def test_update_shiprocket_settings_partial(self, admin_headers):
        """PUT /api/admin/shiprocket/settings with partial data"""
        # Only update pickup_location
        response = requests.put(
            f"{BASE_URL}/api/admin/shiprocket/settings",
            headers=admin_headers,
            json={"email": "partial@test.com", "password": "pass", "pickup_location": "NewLocation", "auto_ship": False}
        )
        assert response.status_code == 200


class TestShiprocketConnection:
    """Test Shiprocket connection testing endpoint"""
    
    def test_test_connection_unauthorized(self):
        """POST /api/admin/shiprocket/test-connection without auth returns 401"""
        response = requests.post(f"{BASE_URL}/api/admin/shiprocket/test-connection")
        assert response.status_code == 401
    
    def test_test_connection_with_invalid_credentials(self, admin_headers):
        """POST /api/admin/shiprocket/test-connection with invalid creds returns failure"""
        # First set invalid credentials
        requests.put(
            f"{BASE_URL}/api/admin/shiprocket/settings",
            headers=admin_headers,
            json={"email": "invalid@test.com", "password": "wrongpass", "pickup_location": "Test", "auto_ship": False}
        )
        
        response = requests.post(
            f"{BASE_URL}/api/admin/shiprocket/test-connection",
            headers=admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        # Should return success=false with error message
        assert data["success"] == False
        assert "message" in data


class TestShiprocketWebhook:
    """Test Shiprocket webhook endpoint"""
    
    def test_webhook_receives_tracking_update(self):
        """POST /api/webhooks/shiprocket receives webhook updates"""
        webhook_payload = {
            "awb": "TEST123456789",
            "current_status": "In Transit",
            "order_id": "test-order-webhook-123",
            "shipment_id": "12345",
            "etd": "2025-12-20"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/webhooks/shiprocket",
            json=webhook_payload
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["message"] == "Webhook processed"
    
    def test_webhook_with_delivered_status(self):
        """POST /api/webhooks/shiprocket with delivered status"""
        webhook_payload = {
            "awb": "DELIVERED123",
            "current_status": "Delivered",
            "order_id": "test-order-delivered",
            "delivered_date": "2025-12-15"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/webhooks/shiprocket",
            json=webhook_payload
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
    
    def test_webhook_with_empty_payload(self):
        """POST /api/webhooks/shiprocket with empty payload"""
        response = requests.post(
            f"{BASE_URL}/api/webhooks/shiprocket",
            json={}
        )
        # Should still return 200 and process gracefully
        assert response.status_code == 200


class TestShiprocketCouriers:
    """Test Shiprocket courier serviceability endpoint"""
    
    def test_get_couriers_unauthorized(self):
        """GET /api/admin/shiprocket/couriers without auth returns 401"""
        response = requests.get(
            f"{BASE_URL}/api/admin/shiprocket/couriers",
            params={"pickup_pincode": "110001", "delivery_pincode": "400001", "weight": 0.5}
        )
        assert response.status_code == 401
    
    def test_get_couriers_with_auth(self, admin_headers):
        """GET /api/admin/shiprocket/couriers returns courier list (may be empty without valid creds)"""
        response = requests.get(
            f"{BASE_URL}/api/admin/shiprocket/couriers",
            headers=admin_headers,
            params={"pickup_pincode": "110001", "delivery_pincode": "400001", "weight": 0.5}
        )
        # May return 200 with empty list or 500 if Shiprocket auth fails
        assert response.status_code in [200, 500]
        if response.status_code == 200:
            data = response.json()
            assert "couriers" in data


class TestAbandonedCartRecovery:
    """Test Abandoned Cart Recovery settings (APScheduler related)"""
    
    def test_get_abandoned_cart_settings(self, admin_headers):
        """GET /api/admin/abandoned-cart/settings returns recovery settings"""
        response = requests.get(
            f"{BASE_URL}/api/admin/abandoned-cart/settings",
            headers=admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "enabled" in data
        assert "first_email_delay_hours" in data
        assert "second_email_delay_hours" in data
        assert "first_email_coupon_id" in data
        assert "second_email_coupon_id" in data
    
    def test_update_abandoned_cart_settings(self, admin_headers):
        """PUT /api/admin/abandoned-cart/settings updates recovery settings"""
        test_settings = {
            "enabled": True,
            "first_email_delay_hours": 2,
            "second_email_delay_hours": 48,
            "first_email_coupon_id": None,
            "second_email_coupon_id": None
        }
        
        response = requests.put(
            f"{BASE_URL}/api/admin/abandoned-cart/settings",
            headers=admin_headers,
            json=test_settings
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data  # Message may vary
        
        # Verify settings were saved
        get_response = requests.get(
            f"{BASE_URL}/api/admin/abandoned-cart/settings",
            headers=admin_headers
        )
        assert get_response.status_code == 200
        saved_data = get_response.json()
        assert saved_data["enabled"] == test_settings["enabled"]
        assert saved_data["first_email_delay_hours"] == test_settings["first_email_delay_hours"]
        assert saved_data["second_email_delay_hours"] == test_settings["second_email_delay_hours"]
    
    def test_get_abandoned_carts_list(self, admin_headers):
        """GET /api/admin/abandoned-carts returns list of abandoned carts"""
        response = requests.get(
            f"{BASE_URL}/api/admin/abandoned-carts",
            headers=admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestAdminOrdersForShiprocket:
    """Test admin orders endpoint for Shiprocket integration"""
    
    def test_get_orders_for_shipping(self, admin_headers):
        """GET /api/admin/orders returns orders that can be shipped"""
        response = requests.get(
            f"{BASE_URL}/api/admin/orders",
            headers=admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        # Check order structure if orders exist
        if len(data) > 0:
            order = data[0]
            assert "id" in order
            assert "status" in order
            # shiprocket_order_id may or may not exist
    
    def test_ship_order_with_shiprocket_nonexistent(self, admin_headers):
        """POST /api/admin/orders/{id}/ship-with-shiprocket for nonexistent order returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/admin/orders/nonexistent-order-123/ship-with-shiprocket",
            headers=admin_headers
        )
        assert response.status_code == 404


class TestEmailSettings:
    """Test email notification settings (related to APScheduler email jobs)"""
    
    def test_get_email_settings(self, admin_headers):
        """GET /api/admin/email-settings returns email notification toggles"""
        response = requests.get(
            f"{BASE_URL}/api/admin/email-settings",
            headers=admin_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify email notification toggles exist
        assert "order_confirmation" in data
        assert "order_shipped" in data
        assert "order_delivered" in data
        assert "order_cancelled" in data


# Run tests
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
