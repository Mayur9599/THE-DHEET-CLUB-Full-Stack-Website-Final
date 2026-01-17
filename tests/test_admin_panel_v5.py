"""
Admin Panel Backend Tests - Iteration 5
Tests for THE DHEET CLUB Admin Dashboard features:
- Admin login/logout
- Dashboard stats
- Product CRUD (with images, descriptions, SKU, status)
- Category management
- Order management (view, update status, tracking)
- Returns management (approve/reject)
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"

class TestAdminAuth:
    """Admin authentication tests"""
    
    def test_admin_login_success(self):
        """Test admin login with correct password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["message"] == "Admin login successful"
        
    def test_admin_login_invalid_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401
        
    def test_admin_verify_valid_token(self):
        """Test admin token verification"""
        # Get token first
        login_resp = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        token = login_resp.json()["token"]
        
        # Verify token
        response = requests.get(f"{BASE_URL}/api/admin/verify", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 200
        data = response.json()
        assert data["valid"] == True
        assert data["role"] == "admin"
        
    def test_admin_verify_no_token(self):
        """Test admin verify without token"""
        response = requests.get(f"{BASE_URL}/api/admin/verify")
        assert response.status_code in [401, 403, 422]


class TestAdminDashboard:
    """Admin dashboard stats tests"""
    
    @pytest.fixture
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    def test_dashboard_stats(self, admin_token):
        """Test dashboard returns all required stats"""
        response = requests.get(f"{BASE_URL}/api/admin/dashboard", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        
        # Verify all required stats are present
        assert "total_products" in data
        assert "total_stock" in data
        assert "out_of_stock" in data
        assert "total_orders" in data
        assert "pending_orders" in data
        assert "total_revenue" in data
        assert "pending_returns" in data
        assert "recent_orders" in data
        
        # Verify data types
        assert isinstance(data["total_products"], int)
        assert isinstance(data["total_stock"], int)
        assert isinstance(data["total_orders"], int)
        assert isinstance(data["total_revenue"], (int, float))
        
    def test_dashboard_unauthorized(self):
        """Test dashboard without auth"""
        response = requests.get(f"{BASE_URL}/api/admin/dashboard")
        assert response.status_code in [401, 403, 422]


class TestAdminProducts:
    """Admin product management tests"""
    
    @pytest.fixture
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    def test_get_products(self, admin_token):
        """Test getting all products"""
        response = requests.get(f"{BASE_URL}/api/admin/products", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
    def test_get_products_with_search(self, admin_token):
        """Test product search"""
        response = requests.get(f"{BASE_URL}/api/admin/products?search=silent", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        
    def test_get_products_with_category_filter(self, admin_token):
        """Test product category filter"""
        response = requests.get(f"{BASE_URL}/api/admin/products?category=Oversized%20T-Shirts", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        
    def test_get_products_with_status_filter(self, admin_token):
        """Test product status filter"""
        response = requests.get(f"{BASE_URL}/api/admin/products?status=active", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        
    def test_create_product(self, admin_token):
        """Test creating a new product"""
        product_data = {
            "name": "TEST_Admin Test Product",
            "category": "Oversized T-Shirts",
            "price": 1299,
            "description": "Test product description",
            "sku": "TEST_SKU_001",
            "status": "active",
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "stock": {"S": 10, "M": 15, "L": 20, "XL": 10, "XXL": 5}
        }
        response = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "product" in data
        assert data["product"]["name"] == "TEST_Admin Test Product"
        return data["product"]["id"]
        
    def test_update_product_name(self, admin_token):
        """Test updating product name"""
        # First create a product
        product_data = {
            "name": "TEST_Update Name Product",
            "category": "Oversized T-Shirts",
            "price": 999,
            "sku": "TEST_SKU_UPDATE_NAME"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Update name
        update_data = {"name": "TEST_Updated Product Name"}
        response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json()["product"]["name"] == "TEST_Updated Product Name"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_update_product_price(self, admin_token):
        """Test updating product price"""
        # First create a product
        product_data = {
            "name": "TEST_Update Price Product",
            "category": "Oversized T-Shirts",
            "price": 999,
            "sku": "TEST_SKU_UPDATE_PRICE"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Update price
        update_data = {"price": 1599}
        response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json()["product"]["price"] == 1599
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_update_product_description(self, admin_token):
        """Test updating product description"""
        product_data = {
            "name": "TEST_Update Desc Product",
            "category": "Oversized T-Shirts",
            "price": 999,
            "sku": "TEST_SKU_UPDATE_DESC"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Update description
        update_data = {"description": "Updated product description with more details"}
        response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert "Updated product description" in response.json()["product"]["description"]
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_update_product_sku(self, admin_token):
        """Test updating product SKU"""
        product_data = {
            "name": "TEST_Update SKU Product",
            "category": "Oversized T-Shirts",
            "price": 999,
            "sku": "TEST_SKU_ORIGINAL"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Update SKU
        update_data = {"sku": "TEST_SKU_UPDATED"}
        response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json()["product"]["sku"] == "TEST_SKU_UPDATED"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_update_product_status(self, admin_token):
        """Test updating product status (Live/Hidden)"""
        product_data = {
            "name": "TEST_Update Status Product",
            "category": "Oversized T-Shirts",
            "price": 999,
            "status": "active",
            "sku": "TEST_SKU_STATUS"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Update status to hidden
        update_data = {"status": "hidden"}
        response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json()["product"]["status"] == "hidden"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_duplicate_product(self, admin_token):
        """Test duplicating a product"""
        # First create a product
        product_data = {
            "name": "TEST_Duplicate Source Product",
            "category": "Oversized T-Shirts",
            "price": 1299,
            "sku": "TEST_SKU_DUP_SOURCE"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Duplicate
        response = requests.post(f"{BASE_URL}/api/admin/products/{product_id}/duplicate", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "product" in data
        assert "(Copy)" in data["product"]["name"]
        
        # Cleanup both products
        requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        requests.delete(f"{BASE_URL}/api/admin/products/{data['product']['id']}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_delete_product(self, admin_token):
        """Test deleting a product"""
        # First create a product
        product_data = {
            "name": "TEST_Delete Product",
            "category": "Oversized T-Shirts",
            "price": 999,
            "sku": "TEST_SKU_DELETE"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/products", json=product_data, headers={"Authorization": f"Bearer {admin_token}"})
        product_id = create_resp.json()["product"]["id"]
        
        # Delete
        response = requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        
        # Verify deleted - should not appear in admin products
        products_resp = requests.get(f"{BASE_URL}/api/admin/products", headers={"Authorization": f"Bearer {admin_token}"})
        products = products_resp.json()
        assert not any(p["id"] == product_id for p in products)


class TestAdminCategories:
    """Admin category management tests"""
    
    @pytest.fixture
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    def test_get_categories(self, admin_token):
        """Test getting all categories"""
        response = requests.get(f"{BASE_URL}/api/admin/categories", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Should have default categories
        assert len(data) >= 3
        
    def test_create_category(self, admin_token):
        """Test creating a new category"""
        category_data = {
            "name": "TEST_New Category",
            "slug": "test-new-category",
            "description": "Test category description",
            "is_active": True,
            "display_order": 10
        }
        response = requests.post(f"{BASE_URL}/api/admin/categories", json=category_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "category" in data
        assert data["category"]["name"] == "TEST_New Category"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/categories/{data['category']['id']}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_update_category(self, admin_token):
        """Test updating a category"""
        # Create category first
        category_data = {
            "name": "TEST_Update Category",
            "slug": "test-update-category",
            "description": "Original description",
            "is_active": True
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/categories", json=category_data, headers={"Authorization": f"Bearer {admin_token}"})
        category_id = create_resp.json()["category"]["id"]
        
        # Update
        update_data = {"name": "TEST_Updated Category Name", "description": "Updated description"}
        response = requests.put(f"{BASE_URL}/api/admin/categories/{category_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json()["category"]["name"] == "TEST_Updated Category Name"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/categories/{category_id}", headers={"Authorization": f"Bearer {admin_token}"})
        
    def test_delete_category(self, admin_token):
        """Test deleting a category"""
        # Create category first
        category_data = {
            "name": "TEST_Delete Category",
            "slug": "test-delete-category"
        }
        create_resp = requests.post(f"{BASE_URL}/api/admin/categories", json=category_data, headers={"Authorization": f"Bearer {admin_token}"})
        category_id = create_resp.json()["category"]["id"]
        
        # Delete
        response = requests.delete(f"{BASE_URL}/api/admin/categories/{category_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200


class TestAdminOrders:
    """Admin order management tests"""
    
    @pytest.fixture
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    def test_get_orders(self, admin_token):
        """Test getting all orders"""
        response = requests.get(f"{BASE_URL}/api/admin/orders", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
    def test_get_orders_with_status_filter(self, admin_token):
        """Test filtering orders by status"""
        response = requests.get(f"{BASE_URL}/api/admin/orders?status=pending", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        # All returned orders should have pending status
        for order in data:
            assert order["status"] == "pending"
            
    def test_get_orders_with_search(self, admin_token):
        """Test searching orders"""
        response = requests.get(f"{BASE_URL}/api/admin/orders?search=test", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        
    def test_update_order_status(self, admin_token):
        """Test updating order status"""
        # Get existing orders
        orders_resp = requests.get(f"{BASE_URL}/api/admin/orders", headers={"Authorization": f"Bearer {admin_token}"})
        orders = orders_resp.json()
        
        if len(orders) > 0:
            order_id = orders[0]["id"]
            original_status = orders[0]["status"]
            
            # Update status
            new_status = "confirmed" if original_status == "pending" else "pending"
            update_data = {"status": new_status}
            response = requests.put(f"{BASE_URL}/api/admin/orders/{order_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
            assert response.status_code == 200
            assert response.json()["order"]["status"] == new_status
            
            # Restore original status
            requests.put(f"{BASE_URL}/api/admin/orders/{order_id}", json={"status": original_status}, headers={"Authorization": f"Bearer {admin_token}"})
        else:
            pytest.skip("No orders available to test status update")
            
    def test_update_order_with_tracking(self, admin_token):
        """Test updating order with tracking info"""
        orders_resp = requests.get(f"{BASE_URL}/api/admin/orders", headers={"Authorization": f"Bearer {admin_token}"})
        orders = orders_resp.json()
        
        if len(orders) > 0:
            order_id = orders[0]["id"]
            
            # Update with tracking
            update_data = {
                "status": "shipped",
                "tracking_number": "TEST123456789",
                "courier": "delhivery"
            }
            response = requests.put(f"{BASE_URL}/api/admin/orders/{order_id}", json=update_data, headers={"Authorization": f"Bearer {admin_token}"})
            assert response.status_code == 200
            data = response.json()
            assert data["order"]["tracking_number"] == "TEST123456789"
            assert data["order"]["courier"] == "delhivery"
            
            # Restore to pending
            requests.put(f"{BASE_URL}/api/admin/orders/{order_id}", json={"status": "pending"}, headers={"Authorization": f"Bearer {admin_token}"})
        else:
            pytest.skip("No orders available to test tracking update")


class TestAdminReturns:
    """Admin returns management tests"""
    
    @pytest.fixture
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    def test_get_returns(self, admin_token):
        """Test getting all returns"""
        response = requests.get(f"{BASE_URL}/api/admin/returns", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
    def test_get_returns_with_status_filter(self, admin_token):
        """Test filtering returns by status"""
        response = requests.get(f"{BASE_URL}/api/admin/returns?status=requested", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200


class TestPublicCategories:
    """Public category endpoint tests"""
    
    def test_get_public_categories(self):
        """Test public categories endpoint"""
        response = requests.get(f"{BASE_URL}/api/categories")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# Cleanup test data after all tests
@pytest.fixture(scope="session", autouse=True)
def cleanup_test_data():
    yield
    # Cleanup any TEST_ prefixed products
    login_resp = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
    if login_resp.status_code == 200:
        token = login_resp.json()["token"]
        products_resp = requests.get(f"{BASE_URL}/api/admin/products", headers={"Authorization": f"Bearer {token}"})
        if products_resp.status_code == 200:
            for product in products_resp.json():
                if product.get("name", "").startswith("TEST_") or product.get("sku", "").startswith("TEST_"):
                    requests.delete(f"{BASE_URL}/api/admin/products/{product['id']}", headers={"Authorization": f"Bearer {token}"})
        
        # Cleanup TEST_ categories
        categories_resp = requests.get(f"{BASE_URL}/api/admin/categories", headers={"Authorization": f"Bearer {token}"})
        if categories_resp.status_code == 200:
            for cat in categories_resp.json():
                if cat.get("name", "").startswith("TEST_"):
                    requests.delete(f"{BASE_URL}/api/admin/categories/{cat['id']}", headers={"Authorization": f"Bearer {token}"})
