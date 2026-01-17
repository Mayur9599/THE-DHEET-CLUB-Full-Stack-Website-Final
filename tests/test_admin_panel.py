"""
Test Admin Panel Features for THE DHEET CLUB
- Admin login with password protection
- Product CRUD operations
- Stock management per size
- Image upload
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://dheet-club-admin.preview.emergentagent.com').rstrip('/')
ADMIN_PASSWORD = "dheet2024admin"


class TestAdminAuthentication:
    """Test admin login and token verification"""
    
    def test_admin_login_success(self):
        """Test admin login with correct password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["message"] == "Admin login successful"
        assert len(data["token"]) > 0
    
    def test_admin_login_invalid_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        data = response.json()
        assert "detail" in data
    
    def test_admin_verify_valid_token(self):
        """Test admin token verification"""
        # First login to get token
        login_response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        token = login_response.json()["token"]
        
        # Verify token
        response = requests.get(f"{BASE_URL}/api/admin/verify", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["valid"] == True
        assert data["role"] == "admin"
    
    def test_admin_verify_invalid_token(self):
        """Test admin verification with invalid token"""
        response = requests.get(f"{BASE_URL}/api/admin/verify", headers={
            "Authorization": "Bearer invalid_token_here"
        })
        assert response.status_code == 401
    
    def test_admin_verify_no_token(self):
        """Test admin verification without token"""
        response = requests.get(f"{BASE_URL}/api/admin/verify")
        assert response.status_code == 401


class TestAdminProductManagement:
    """Test admin product CRUD operations"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_admin_get_products(self, admin_token):
        """Test getting all products as admin"""
        response = requests.get(f"{BASE_URL}/api/admin/products", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 6  # Should have at least 6 products
        
        # Verify product structure
        for product in data:
            assert "id" in product
            assert "name" in product
            assert "price" in product
            assert "stock" in product
            assert "sizes" in product
    
    def test_admin_get_products_unauthorized(self):
        """Test getting products without admin token"""
        response = requests.get(f"{BASE_URL}/api/admin/products")
        assert response.status_code == 401
    
    def test_admin_create_product(self, admin_token):
        """Test creating a new product"""
        test_product = {
            "name": f"TEST_PRODUCT_{uuid.uuid4().hex[:8]}",
            "collection": "Oversized T-Shirts",
            "fit_type": "Oversized",
            "price": 1299,
            "description": "Test product description",
            "fabric": "100% Cotton",
            "fit": "Oversized",
            "care": "Machine wash cold",
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "stock": {"S": 5, "M": 10, "L": 15, "XL": 10, "XXL": 5},
            "images": [],
            "featured": False,
            "bestseller": False,
            "limited": False
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/products", 
            json=test_product,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "product" in data
        assert data["product"]["name"] == test_product["name"]
        assert data["product"]["price"] == test_product["price"]
        assert "id" in data["product"]
        
        # Store product ID for cleanup
        return data["product"]["id"]
    
    def test_admin_update_product_stock(self, admin_token):
        """Test updating product stock per size"""
        # Get existing products
        products_response = requests.get(f"{BASE_URL}/api/admin/products", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        products = products_response.json()
        
        if len(products) > 0:
            product_id = products[0]["id"]
            original_stock = products[0].get("stock", {})
            
            # Update stock for size M
            new_stock = {**original_stock, "M": 99}
            response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}",
                json={"stock": new_stock},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200
            
            # Verify update
            data = response.json()
            assert data["product"]["stock"]["M"] == 99
            
            # Restore original stock
            requests.put(f"{BASE_URL}/api/admin/products/{product_id}",
                json={"stock": original_stock},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
    
    def test_admin_update_product_price(self, admin_token):
        """Test updating product price"""
        products_response = requests.get(f"{BASE_URL}/api/admin/products", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        products = products_response.json()
        
        if len(products) > 0:
            product_id = products[0]["id"]
            original_price = products[0]["price"]
            
            # Update price
            response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}",
                json={"price": 9999},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200
            assert response.json()["product"]["price"] == 9999
            
            # Restore original price
            requests.put(f"{BASE_URL}/api/admin/products/{product_id}",
                json={"price": original_price},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
    
    def test_admin_update_product_flags(self, admin_token):
        """Test updating product featured/bestseller/limited flags"""
        products_response = requests.get(f"{BASE_URL}/api/admin/products", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        products = products_response.json()
        
        if len(products) > 0:
            product_id = products[0]["id"]
            
            # Update flags
            response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}",
                json={"featured": True, "bestseller": True, "limited": True},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200
            data = response.json()
            assert data["product"]["featured"] == True
            assert data["product"]["bestseller"] == True
            assert data["product"]["limited"] == True


class TestAdminProductDelete:
    """Test admin product deletion - separate class to avoid affecting other tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_admin_delete_product(self, admin_token):
        """Test deleting a product - creates and deletes a test product"""
        # First create a test product
        test_product = {
            "name": f"TEST_DELETE_{uuid.uuid4().hex[:8]}",
            "collection": "Oversized T-Shirts",
            "price": 999,
            "sizes": ["S", "M", "L"],
            "stock": {"S": 1, "M": 1, "L": 1}
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/products",
            json=test_product,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert create_response.status_code == 200
        product_id = create_response.json()["product"]["id"]
        
        # Delete the product
        delete_response = requests.delete(f"{BASE_URL}/api/admin/products/{product_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200
        
        # Verify product is deleted - check public products endpoint
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product_ids = [p["id"] for p in products]
        assert product_id not in product_ids


class TestPublicProductsAPI:
    """Test public products API"""
    
    def test_get_all_products(self):
        """Test getting all products"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 6
    
    def test_get_product_by_id(self):
        """Test getting a single product by ID"""
        response = requests.get(f"{BASE_URL}/api/products/prod_001")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == "prod_001"
        assert "name" in data
        assert "price" in data
    
    def test_get_product_not_found(self):
        """Test getting non-existent product"""
        response = requests.get(f"{BASE_URL}/api/products/nonexistent_id")
        assert response.status_code == 404
    
    def test_filter_products_by_collection(self):
        """Test filtering products by collection"""
        response = requests.get(f"{BASE_URL}/api/products?collection=Oversized%20T-Shirts")
        assert response.status_code == 200
        data = response.json()
        for product in data:
            assert product["collection"] == "Oversized T-Shirts"
    
    def test_filter_featured_products(self):
        """Test filtering featured products"""
        response = requests.get(f"{BASE_URL}/api/products?featured=true")
        assert response.status_code == 200
        data = response.json()
        for product in data:
            assert product.get("featured") == True


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
