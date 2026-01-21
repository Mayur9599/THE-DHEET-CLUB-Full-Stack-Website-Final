"""
Backend API Tests for THE DHEET CLUB Streetwear E-commerce Platform
Tests: Products, Auth, Cart, Wishlist, Collections, Contact
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com')

# Test user credentials
TEST_EMAIL = f"test_{uuid.uuid4().hex[:8]}@example.com"
TEST_PASSWORD = "TestPass123!"
TEST_NAME = "Test User"


class TestHealthAndProducts:
    """Test product endpoints - no auth required"""
    
    def test_get_all_products(self):
        """Should return all 6 products"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        products = response.json()
        assert isinstance(products, list)
        assert len(products) == 6, f"Expected 6 products, got {len(products)}"
        print(f"✓ GET /api/products - Found {len(products)} products")
    
    def test_get_featured_products(self):
        """Should return featured products"""
        response = requests.get(f"{BASE_URL}/api/products?featured=true")
        assert response.status_code == 200
        products = response.json()
        assert isinstance(products, list)
        assert len(products) >= 1, "Should have at least 1 featured product"
        for p in products:
            assert p.get('featured') == True
        print(f"✓ GET /api/products?featured=true - Found {len(products)} featured products")
    
    def test_get_bestseller_products(self):
        """Should return bestseller products"""
        response = requests.get(f"{BASE_URL}/api/products?bestseller=true")
        assert response.status_code == 200
        products = response.json()
        assert isinstance(products, list)
        assert len(products) >= 1, "Should have at least 1 bestseller product"
        for p in products:
            assert p.get('bestseller') == True
        print(f"✓ GET /api/products?bestseller=true - Found {len(products)} bestsellers")
    
    def test_get_single_product(self):
        """Should return product details by ID"""
        response = requests.get(f"{BASE_URL}/api/products/prod_001")
        assert response.status_code == 200
        product = response.json()
        assert product['id'] == 'prod_001'
        assert product['name'] == 'SILENT POWER TEE'
        assert 'price' in product
        assert 'sizes' in product
        assert 'images' in product
        print(f"✓ GET /api/products/prod_001 - Product: {product['name']}")
    
    def test_get_nonexistent_product(self):
        """Should return 404 for non-existent product"""
        response = requests.get(f"{BASE_URL}/api/products/nonexistent_id")
        assert response.status_code == 404
        print("✓ GET /api/products/nonexistent_id - Returns 404 as expected")
    
    def test_get_collections(self):
        """Should return list of collections"""
        response = requests.get(f"{BASE_URL}/api/collections")
        assert response.status_code == 200
        collections = response.json()
        assert isinstance(collections, list)
        assert len(collections) >= 1
        print(f"✓ GET /api/collections - Found {len(collections)} collections: {collections}")


class TestAuthentication:
    """Test user registration and login"""
    
    def test_register_new_user(self):
        """Should register a new user"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "name": TEST_NAME,
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert 'token' in data
        assert 'user' in data
        assert data['user']['email'] == TEST_EMAIL
        assert data['user']['name'] == TEST_NAME
        print(f"✓ POST /api/auth/register - User registered: {TEST_EMAIL}")
    
    def test_register_duplicate_email(self):
        """Should reject duplicate email registration"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Another User",
            "email": TEST_EMAIL,
            "password": "AnotherPass123!"
        })
        assert response.status_code == 400
        print("✓ POST /api/auth/register - Duplicate email rejected")
    
    def test_login_valid_credentials(self):
        """Should login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert 'token' in data
        assert 'user' in data
        assert data['user']['email'] == TEST_EMAIL
        print(f"✓ POST /api/auth/login - Login successful")
    
    def test_login_invalid_credentials(self):
        """Should reject invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": "WrongPassword123!"
        })
        assert response.status_code == 401
        print("✓ POST /api/auth/login - Invalid credentials rejected")
    
    def test_get_me_authenticated(self):
        """Should return user info when authenticated"""
        # First login to get token
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        token = login_response.json()['token']
        
        # Get user info
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert data['email'] == TEST_EMAIL
        print(f"✓ GET /api/auth/me - User info retrieved")
    
    def test_google_auth_disabled(self):
        """Google OAuth should return 503 or 520 (disabled)"""
        response = requests.get(f"{BASE_URL}/api/auth/google/url")
        # 503 = Service Unavailable (expected), 520 = Cloudflare proxy error
        assert response.status_code in [503, 520], f"Expected 503 or 520, got {response.status_code}"
        print(f"✓ GET /api/auth/google/url - Returns {response.status_code} (disabled as expected)")


class TestCartFunctionality:
    """Test cart operations - requires authentication"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        self.token = login_response.json()['token']
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_add_to_cart(self):
        """Should add item to cart"""
        response = requests.post(f"{BASE_URL}/api/cart", 
            json={
                "product_id": "prod_001",
                "size": "M",
                "quantity": 1
            },
            headers=self.headers
        )
        assert response.status_code == 200
        print("✓ POST /api/cart - Item added to cart")
    
    def test_get_cart(self):
        """Should retrieve cart items"""
        response = requests.get(f"{BASE_URL}/api/cart", headers=self.headers)
        assert response.status_code == 200
        cart = response.json()
        assert isinstance(cart, list)
        print(f"✓ GET /api/cart - Cart has {len(cart)} items")
    
    def test_cart_unauthorized(self):
        """Should reject cart access without auth"""
        response = requests.get(f"{BASE_URL}/api/cart")
        assert response.status_code in [401, 403]
        print("✓ GET /api/cart (no auth) - Unauthorized access rejected")
    
    def test_clear_cart(self):
        """Should clear all cart items"""
        response = requests.delete(f"{BASE_URL}/api/cart", headers=self.headers)
        assert response.status_code == 200
        
        # Verify cart is empty
        cart_response = requests.get(f"{BASE_URL}/api/cart", headers=self.headers)
        cart = cart_response.json()
        assert len(cart) == 0
        print("✓ DELETE /api/cart - Cart cleared")


class TestWishlistFunctionality:
    """Test wishlist operations - requires authentication"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        self.token = login_response.json()['token']
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_add_to_wishlist(self):
        """Should add item to wishlist"""
        response = requests.post(f"{BASE_URL}/api/wishlist", 
            json={"product_id": "prod_002"},
            headers=self.headers
        )
        assert response.status_code == 200
        print("✓ POST /api/wishlist - Item added to wishlist")
    
    def test_get_wishlist(self):
        """Should retrieve wishlist items"""
        response = requests.get(f"{BASE_URL}/api/wishlist", headers=self.headers)
        assert response.status_code == 200
        wishlist = response.json()
        assert isinstance(wishlist, list)
        print(f"✓ GET /api/wishlist - Wishlist has {len(wishlist)} items")
    
    def test_remove_from_wishlist(self):
        """Should remove item from wishlist"""
        response = requests.delete(f"{BASE_URL}/api/wishlist/prod_002", headers=self.headers)
        assert response.status_code == 200
        print("✓ DELETE /api/wishlist/prod_002 - Item removed from wishlist")


class TestAddressFunctionality:
    """Test address management - requires authentication"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        self.token = login_response.json()['token']
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_add_address(self):
        """Should add a new address"""
        response = requests.post(f"{BASE_URL}/api/addresses", 
            json={
                "full_name": "Test User",
                "phone": "9876543210",
                "address_line1": "123 Test Street",
                "address_line2": "Apt 4B",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "is_default": True
            },
            headers=self.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert 'id' in data
        print("✓ POST /api/addresses - Address added")
    
    def test_get_addresses(self):
        """Should retrieve user addresses"""
        response = requests.get(f"{BASE_URL}/api/addresses", headers=self.headers)
        assert response.status_code == 200
        addresses = response.json()
        assert isinstance(addresses, list)
        print(f"✓ GET /api/addresses - Found {len(addresses)} addresses")


class TestContactForm:
    """Test contact form submission"""
    
    def test_submit_contact_form(self):
        """Should submit contact form"""
        response = requests.post(f"{BASE_URL}/api/contact", json={
            "name": "Test Contact",
            "email": "contact@test.com",
            "message": "This is a test message"
        })
        assert response.status_code == 200
        print("✓ POST /api/contact - Contact form submitted")


class TestSocialMediaSettings:
    """Test social media settings endpoint"""
    
    def test_get_social_media_settings(self):
        """Should retrieve social media settings"""
        response = requests.get(f"{BASE_URL}/api/settings/social-media")
        assert response.status_code == 200
        data = response.json()
        assert 'instagram_url' in data or 'facebook_url' in data or data == {}
        print("✓ GET /api/settings/social-media - Settings retrieved")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
