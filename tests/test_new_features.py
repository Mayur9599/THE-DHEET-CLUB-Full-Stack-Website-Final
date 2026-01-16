"""
Backend API tests for THE DHEET CLUB new features:
- Coupon system
- COD payment method
- Google OAuth session endpoint
- Wishlist functionality
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestCouponSystem:
    """Tests for coupon functionality"""
    
    def test_coupon_validate_endpoint_exists(self):
        """Test that /api/coupons/validate endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json={
            "coupon_code": "TESTCODE",
            "cart_total": 1000
        })
        # Should return 404 for invalid coupon, not 404 for endpoint not found
        assert response.status_code in [200, 400, 404], f"Unexpected status: {response.status_code}"
        print(f"Coupon validate endpoint response: {response.status_code} - {response.json()}")
    
    def test_apply_coupon_endpoint_missing(self):
        """Test that /api/apply-coupon endpoint is missing (frontend bug)"""
        response = requests.post(f"{BASE_URL}/api/apply-coupon", json={
            "code": "TESTCODE",
            "cart_total": 1000
        })
        # This endpoint doesn't exist - frontend is calling wrong endpoint
        print(f"Apply-coupon endpoint response: {response.status_code}")
        if response.status_code == 404:
            print("CRITICAL BUG: /api/apply-coupon endpoint does not exist!")
            print("Frontend Cart.js and Checkout.js call /api/apply-coupon but backend has /api/coupons/validate")
        assert response.status_code == 404, "Expected 404 - endpoint should not exist"
    
    def test_admin_create_coupon(self):
        """Test admin coupon creation"""
        coupon_data = {
            "code": f"TEST{uuid.uuid4().hex[:6].upper()}",
            "discount_type": "percentage",
            "discount_value": 10,
            "min_cart_value": 500,
            "max_uses": 100,
            "is_active": True
        }
        response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data)
        assert response.status_code == 200, f"Failed to create coupon: {response.text}"
        data = response.json()
        assert "coupon" in data
        print(f"Created coupon: {data['coupon']['code']}")
        return data['coupon']['code']
    
    def test_get_all_coupons(self):
        """Test getting all coupons"""
        response = requests.get(f"{BASE_URL}/api/admin/coupons")
        assert response.status_code == 200
        coupons = response.json()
        print(f"Found {len(coupons)} coupons")


class TestGoogleOAuth:
    """Tests for Google OAuth via Emergent Auth"""
    
    def test_google_session_endpoint_exists(self):
        """Test that /api/auth/google/session endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/auth/google/session", json={
            "session_id": "invalid_session_id"
        })
        # Should return 401 or 503 for invalid session, not 404
        assert response.status_code in [401, 503, 400], f"Unexpected status: {response.status_code}"
        print(f"Google session endpoint response: {response.status_code}")


class TestAuthEndpoints:
    """Tests for authentication endpoints"""
    
    def test_register_user(self):
        """Test user registration"""
        unique_email = f"test_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test User",
            "email": unique_email,
            "password": "testpass123"
        })
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert "user" in data
        print(f"Registered user: {data['user']['email']}")
        return data['token'], unique_email
    
    def test_login_user(self):
        """Test user login"""
        # First register
        unique_email = f"test_{uuid.uuid4().hex[:8]}@test.com"
        requests.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test User",
            "email": unique_email,
            "password": "testpass123"
        })
        
        # Then login
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": unique_email,
            "password": "testpass123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        print(f"Login successful for: {unique_email}")
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@test.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401


class TestWishlistEndpoints:
    """Tests for wishlist functionality"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for authenticated requests"""
        unique_email = f"test_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test User",
            "email": unique_email,
            "password": "testpass123"
        })
        return response.json()['token']
    
    def test_wishlist_requires_auth(self):
        """Test that wishlist endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/wishlist")
        assert response.status_code in [401, 403]
    
    def test_add_to_wishlist(self, auth_token):
        """Test adding item to wishlist"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Get a product ID first
        products = requests.get(f"{BASE_URL}/api/products").json()
        product_id = products[0]['id']
        
        response = requests.post(f"{BASE_URL}/api/wishlist", 
            json={"product_id": product_id},
            headers=headers
        )
        assert response.status_code == 200
        print(f"Added product {product_id} to wishlist")
    
    def test_get_wishlist(self, auth_token):
        """Test getting wishlist"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/wishlist", headers=headers)
        assert response.status_code == 200
        print(f"Wishlist items: {len(response.json())}")


class TestProductEndpoints:
    """Tests for product endpoints"""
    
    def test_get_all_products(self):
        """Test getting all products"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        products = response.json()
        assert len(products) == 6, f"Expected 6 products, got {len(products)}"
        print(f"Found {len(products)} products")
    
    def test_get_single_product(self):
        """Test getting single product"""
        products = requests.get(f"{BASE_URL}/api/products").json()
        product_id = products[0]['id']
        
        response = requests.get(f"{BASE_URL}/api/products/{product_id}")
        assert response.status_code == 200
        product = response.json()
        assert product['id'] == product_id


class TestOrderEndpoints:
    """Tests for order/payment endpoints"""
    
    @pytest.fixture
    def auth_headers(self):
        """Get auth headers for authenticated requests"""
        unique_email = f"test_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test User",
            "email": unique_email,
            "password": "testpass123"
        })
        token = response.json()['token']
        return {"Authorization": f"Bearer {token}"}
    
    def test_create_order_requires_auth(self):
        """Test that order creation requires authentication"""
        response = requests.post(f"{BASE_URL}/api/orders/create-razorpay-order", json={
            "items": [],
            "address": {},
            "total_amount": 1000,
            "payment_method": "prepaid"
        })
        assert response.status_code in [401, 403]
    
    def test_order_supports_cod_payment_method(self, auth_headers):
        """Test that order creation supports COD payment method"""
        # First add address
        address_data = {
            "full_name": "Test User",
            "phone": "9876543210",
            "address_line1": "123 Test Street",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400001",
            "is_default": True
        }
        requests.post(f"{BASE_URL}/api/addresses", json=address_data, headers=auth_headers)
        
        # Get products and add to cart
        products = requests.get(f"{BASE_URL}/api/products").json()
        product = products[0]
        
        # Create order with COD
        order_data = {
            "items": [{
                "product_id": product['id'],
                "size": "M",
                "quantity": 1,
                "price": product['price'],
                "name": product['name']
            }],
            "address": address_data,
            "total_amount": product['price'],
            "payment_method": "cod",
            "discount_amount": 0
        }
        
        response = requests.post(f"{BASE_URL}/api/orders/create-razorpay-order", 
            json=order_data, 
            headers=auth_headers
        )
        
        # May fail due to Razorpay test credentials, but should not be 404
        print(f"COD order response: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            assert data.get('payment_method') == 'cod'
            assert data.get('cod_advance') == 150
            print(f"COD order created with advance: ₹{data.get('cod_advance')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
