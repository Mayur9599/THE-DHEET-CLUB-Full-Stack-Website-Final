"""
Test Suite for Multi-Category Product Assignment and Color Variants Features
Tests:
1. Category Management CRUD (Create, Read, Update, Delete)
2. Category Reorder functionality
3. Multi-category product assignment
4. Color variants with stock per size/color
5. Product filtering by category (multi-category support)
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"

class TestCategoryManagement:
    """Test Category CRUD and Reorder functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_categories(self):
        """GET /api/admin/categories - Returns list of categories"""
        response = requests.get(f"{BASE_URL}/api/admin/categories", headers=self.headers)
        assert response.status_code == 200
        categories = response.json()
        assert isinstance(categories, list)
        print(f"✓ GET /api/admin/categories - Found {len(categories)} categories")
        
        # Verify category structure
        if categories:
            cat = categories[0]
            assert "id" in cat
            assert "name" in cat
            assert "slug" in cat
            print(f"✓ Category structure valid: {cat.get('name')}")
    
    def test_create_category(self):
        """POST /api/admin/categories - Creates new category"""
        test_category = {
            "name": f"TEST_Category_{uuid.uuid4().hex[:6]}",
            "slug": f"test-category-{uuid.uuid4().hex[:6]}",
            "description": "Test category for automated testing",
            "is_active": True,
            "display_order": 99
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/categories", json=test_category, headers=self.headers)
        assert response.status_code == 200, f"Create category failed: {response.text}"
        data = response.json()
        assert "category" in data or "message" in data
        print(f"✓ POST /api/admin/categories - Created category: {test_category['name']}")
        
        # Store for cleanup
        if "category" in data:
            self.created_category_id = data["category"].get("id")
    
    def test_update_category(self):
        """PUT /api/admin/categories/{id} - Updates category"""
        # First create a category to update
        test_category = {
            "name": f"TEST_Update_{uuid.uuid4().hex[:6]}",
            "slug": f"test-update-{uuid.uuid4().hex[:6]}",
            "description": "Category to be updated",
            "is_active": True,
            "display_order": 98
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/categories", json=test_category, headers=self.headers)
        assert create_response.status_code == 200
        category_id = create_response.json().get("category", {}).get("id")
        
        if category_id:
            # Update the category
            update_data = {
                "name": f"TEST_Updated_{uuid.uuid4().hex[:6]}",
                "description": "Updated description"
            }
            
            update_response = requests.put(f"{BASE_URL}/api/admin/categories/{category_id}", json=update_data, headers=self.headers)
            assert update_response.status_code == 200, f"Update category failed: {update_response.text}"
            print(f"✓ PUT /api/admin/categories/{category_id} - Category updated")
            
            # Verify update
            data = update_response.json()
            if "category" in data:
                assert data["category"]["description"] == "Updated description"
                print(f"✓ Category update verified")
            
            # Cleanup
            requests.delete(f"{BASE_URL}/api/admin/categories/{category_id}", headers=self.headers)
    
    def test_delete_category(self):
        """DELETE /api/admin/categories/{id} - Deletes category"""
        # First create a category to delete
        test_category = {
            "name": f"TEST_Delete_{uuid.uuid4().hex[:6]}",
            "slug": f"test-delete-{uuid.uuid4().hex[:6]}",
            "description": "Category to be deleted",
            "is_active": True,
            "display_order": 97
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/categories", json=test_category, headers=self.headers)
        assert create_response.status_code == 200
        category_id = create_response.json().get("category", {}).get("id")
        
        if category_id:
            # Delete the category
            delete_response = requests.delete(f"{BASE_URL}/api/admin/categories/{category_id}", headers=self.headers)
            assert delete_response.status_code == 200, f"Delete category failed: {delete_response.text}"
            print(f"✓ DELETE /api/admin/categories/{category_id} - Category deleted")
    
    def test_reorder_categories(self):
        """PUT /api/admin/categories/reorder - Reorders categories"""
        # Get current categories
        get_response = requests.get(f"{BASE_URL}/api/admin/categories", headers=self.headers)
        assert get_response.status_code == 200
        categories = get_response.json()
        
        if len(categories) >= 2:
            # Create reorder payload
            reorder_data = [
                {"id": categories[0]["id"], "display_order": 2},
                {"id": categories[1]["id"], "display_order": 1}
            ]
            
            reorder_response = requests.put(f"{BASE_URL}/api/admin/categories/reorder", json=reorder_data, headers=self.headers)
            assert reorder_response.status_code == 200, f"Reorder categories failed: {reorder_response.text}"
            print(f"✓ PUT /api/admin/categories/reorder - Categories reordered")
        else:
            print("⚠ Not enough categories to test reorder")


class TestMultiCategoryProducts:
    """Test Multi-Category Product Assignment"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_create_product_with_multiple_categories(self):
        """POST /api/admin/products - Creates product with multiple categories"""
        test_product = {
            "name": f"TEST_MultiCat_Product_{uuid.uuid4().hex[:6]}",
            "price": 999,
            "category": "Oversized T-Shirts",  # Primary category (backward compatible)
            "categories": ["Oversized T-Shirts", "Typography T-Shirts"],  # Multiple categories
            "description": "Test product with multiple categories",
            "status": "active",
            "stock": {"S": 5, "M": 10, "L": 8}
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/products", json=test_product, headers=self.headers)
        assert response.status_code == 200, f"Create product failed: {response.text}"
        data = response.json()
        print(f"✓ POST /api/admin/products - Created product with multiple categories")
        
        # Store product ID for cleanup
        if "product" in data:
            self.created_product_id = data["product"].get("id")
            # Verify categories array
            product = data["product"]
            if "categories" in product:
                assert len(product["categories"]) >= 1
                print(f"✓ Product has categories: {product['categories']}")
    
    def test_update_product_categories(self):
        """PUT /api/admin/products/{id} - Updates product categories"""
        # First create a product
        test_product = {
            "name": f"TEST_UpdateCat_{uuid.uuid4().hex[:6]}",
            "price": 899,
            "category": "Oversized T-Shirts",
            "categories": ["Oversized T-Shirts"],
            "status": "active",
            "stock": {"S": 5, "M": 10}
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/products", json=test_product, headers=self.headers)
        assert create_response.status_code == 200
        product_id = create_response.json().get("product", {}).get("id")
        
        if product_id:
            # Update categories
            update_data = {
                "categories": ["Oversized T-Shirts", "Regular Fit T-Shirts", "Typography T-Shirts"]
            }
            
            update_response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers=self.headers)
            assert update_response.status_code == 200, f"Update product categories failed: {update_response.text}"
            print(f"✓ PUT /api/admin/products/{product_id} - Updated product categories")
            
            # Cleanup
            requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers=self.headers)
    
    def test_filter_products_by_category(self):
        """GET /api/products?category=X - Returns products in category (multi-category support)"""
        # Get categories first
        cat_response = requests.get(f"{BASE_URL}/api/admin/categories", headers=self.headers)
        categories = cat_response.json()
        
        if categories:
            category_name = categories[0].get("name", "Oversized T-Shirts")
            
            # Filter products by category
            response = requests.get(f"{BASE_URL}/api/products?category={category_name}")
            assert response.status_code == 200, f"Filter products failed: {response.text}"
            products = response.json()
            print(f"✓ GET /api/products?category={category_name} - Found {len(products)} products")


class TestColorVariants:
    """Test Color Variants with Stock per Size/Color"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_create_product_with_color_variants(self):
        """POST /api/admin/products - Creates product with color variants and stock per size/color"""
        test_product = {
            "name": f"TEST_ColorVar_Product_{uuid.uuid4().hex[:6]}",
            "price": 1299,
            "category": "Oversized T-Shirts",
            "categories": ["Oversized T-Shirts"],
            "description": "Test product with color variants",
            "status": "active",
            "color_variants": [
                {
                    "id": f"color_{uuid.uuid4().hex[:8]}",
                    "name": "Black",
                    "hex": "#000000",
                    "images": [],
                    "stock": {"S": 5, "M": 10, "L": 8, "XL": 6, "XXL": 3}
                },
                {
                    "id": f"color_{uuid.uuid4().hex[:8]}",
                    "name": "White",
                    "hex": "#FFFFFF",
                    "images": [],
                    "stock": {"S": 7, "M": 12, "L": 9, "XL": 5, "XXL": 2}
                },
                {
                    "id": f"color_{uuid.uuid4().hex[:8]}",
                    "name": "Navy",
                    "hex": "#1E3A5F",
                    "images": [],
                    "stock": {"S": 4, "M": 8, "L": 6, "XL": 4, "XXL": 1}
                }
            ]
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/products", json=test_product, headers=self.headers)
        assert response.status_code == 200, f"Create product with color variants failed: {response.text}"
        data = response.json()
        print(f"✓ POST /api/admin/products - Created product with color variants")
        
        # Verify color variants
        if "product" in data:
            product = data["product"]
            if "color_variants" in product:
                assert len(product["color_variants"]) == 3
                print(f"✓ Product has {len(product['color_variants'])} color variants")
                
                # Verify stock per size/color
                for variant in product["color_variants"]:
                    assert "stock" in variant
                    assert "name" in variant
                    assert "hex" in variant
                    print(f"  - {variant['name']}: {sum(variant['stock'].values())} total units")
            
            # Cleanup
            product_id = product.get("id")
            if product_id:
                requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers=self.headers)
    
    def test_update_product_color_variants(self):
        """PUT /api/admin/products/{id} - Updates product color variants"""
        # First create a product
        test_product = {
            "name": f"TEST_UpdateColor_{uuid.uuid4().hex[:6]}",
            "price": 1199,
            "category": "Oversized T-Shirts",
            "status": "active",
            "color_variants": [
                {
                    "id": f"color_{uuid.uuid4().hex[:8]}",
                    "name": "Black",
                    "hex": "#000000",
                    "stock": {"S": 5, "M": 10}
                }
            ]
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/products", json=test_product, headers=self.headers)
        assert create_response.status_code == 200
        product_id = create_response.json().get("product", {}).get("id")
        
        if product_id:
            # Update color variants - add more colors
            update_data = {
                "color_variants": [
                    {
                        "id": f"color_{uuid.uuid4().hex[:8]}",
                        "name": "Black",
                        "hex": "#000000",
                        "stock": {"S": 10, "M": 15, "L": 12}
                    },
                    {
                        "id": f"color_{uuid.uuid4().hex[:8]}",
                        "name": "Red",
                        "hex": "#DC2626",
                        "stock": {"S": 8, "M": 12, "L": 10}
                    }
                ]
            }
            
            update_response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers=self.headers)
            assert update_response.status_code == 200, f"Update color variants failed: {update_response.text}"
            print(f"✓ PUT /api/admin/products/{product_id} - Updated color variants")
            
            # Cleanup
            requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers=self.headers)
    
    def test_get_product_with_color_variants(self):
        """GET /api/products/{id} - Returns product with color variants"""
        # First create a product with color variants
        test_product = {
            "name": f"TEST_GetColor_{uuid.uuid4().hex[:6]}",
            "price": 1099,
            "category": "Oversized T-Shirts",
            "status": "active",
            "color_variants": [
                {
                    "id": f"color_{uuid.uuid4().hex[:8]}",
                    "name": "Olive",
                    "hex": "#6B7F59",
                    "stock": {"S": 5, "M": 10, "L": 8}
                }
            ]
        }
        
        create_response = requests.post(f"{BASE_URL}/api/admin/products", json=test_product, headers=self.headers)
        assert create_response.status_code == 200
        product_id = create_response.json().get("product", {}).get("id")
        
        if product_id:
            # Get product (public endpoint)
            get_response = requests.get(f"{BASE_URL}/api/products/{product_id}")
            assert get_response.status_code == 200, f"Get product failed: {get_response.text}"
            product = get_response.json()
            
            # Verify color variants in response
            if "color_variants" in product:
                assert len(product["color_variants"]) >= 1
                print(f"✓ GET /api/products/{product_id} - Product has color variants")
            
            # Cleanup
            requests.delete(f"{BASE_URL}/api/admin/products/{product_id}", headers=self.headers)


class TestPublicCategoryEndpoints:
    """Test Public Category Endpoints"""
    
    def test_get_public_categories(self):
        """GET /api/categories - Returns active categories (public)"""
        response = requests.get(f"{BASE_URL}/api/categories")
        assert response.status_code == 200, f"Get public categories failed: {response.text}"
        categories = response.json()
        assert isinstance(categories, list)
        print(f"✓ GET /api/categories (public) - Found {len(categories)} active categories")
        
        # Verify only active categories are returned
        for cat in categories:
            # Public endpoint should only return active categories
            if "is_active" in cat:
                assert cat["is_active"] == True
    
    def test_products_filter_by_category_public(self):
        """GET /api/products?category=X - Public endpoint filters by category"""
        # Get categories first
        cat_response = requests.get(f"{BASE_URL}/api/categories")
        categories = cat_response.json()
        
        if categories:
            category_name = categories[0].get("name", "Oversized T-Shirts")
            
            response = requests.get(f"{BASE_URL}/api/products?category={category_name}")
            assert response.status_code == 200
            products = response.json()
            print(f"✓ GET /api/products?category={category_name} (public) - Found {len(products)} products")


class TestCleanup:
    """Cleanup test data"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        if response.status_code == 200:
            self.token = response.json()["token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_cleanup_test_categories(self):
        """Cleanup TEST_ prefixed categories"""
        response = requests.get(f"{BASE_URL}/api/admin/categories", headers=self.headers)
        if response.status_code == 200:
            categories = response.json()
            for cat in categories:
                if cat.get("name", "").startswith("TEST_"):
                    requests.delete(f"{BASE_URL}/api/admin/categories/{cat['id']}", headers=self.headers)
                    print(f"  Cleaned up category: {cat['name']}")
        print("✓ Cleanup completed")
    
    def test_cleanup_test_products(self):
        """Cleanup TEST_ prefixed products"""
        response = requests.get(f"{BASE_URL}/api/admin/products", headers=self.headers)
        if response.status_code == 200:
            products = response.json()
            for product in products:
                if product.get("name", "").startswith("TEST_"):
                    requests.delete(f"{BASE_URL}/api/admin/products/{product['id']}", headers=self.headers)
                    print(f"  Cleaned up product: {product['name']}")
        print("✓ Product cleanup completed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
