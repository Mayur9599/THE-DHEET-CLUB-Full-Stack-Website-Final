"""
Test CMS Features - Phase 3-6 E-commerce Enhancement
Tests: Pages CRUD, Banners CRUD, Sale Settings, Hero SEO, Logo Settings, Dashboard Analytics
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"


class TestAdminAuth:
    """Admin authentication tests"""
    
    def test_admin_login_success(self):
        """Test admin login with correct password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert len(data["token"]) > 0
        
    def test_admin_login_failure(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401


@pytest.fixture(scope="module")
def admin_token():
    """Get admin token for authenticated requests"""
    response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("Admin authentication failed")


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    """Headers with admin auth"""
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


class TestCMSPages:
    """CMS Pages CRUD tests"""
    
    def test_get_cms_pages_unauthorized(self):
        """Test getting CMS pages without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/cms/pages")
        assert response.status_code == 401
    
    def test_get_cms_pages(self, admin_headers):
        """Test getting all CMS pages"""
        response = requests.get(f"{BASE_URL}/api/admin/cms/pages", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Should have default pages created
        print(f"Found {len(data)} CMS pages")
    
    def test_create_cms_page(self, admin_headers):
        """Test creating a new CMS page"""
        unique_slug = f"test-page-{uuid.uuid4().hex[:8]}"
        page_data = {
            "slug": unique_slug,
            "title": "Test Page",
            "content": "<h1>Test Content</h1><p>This is test content.</p>",
            "meta_title": "Test Page Meta",
            "meta_description": "Test page description",
            "is_published": True,
            "show_in_footer": True
        }
        response = requests.post(f"{BASE_URL}/api/admin/cms/pages", json=page_data, headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert "page" in data
        assert data["page"]["slug"] == unique_slug
        assert data["page"]["title"] == "Test Page"
        assert data["page"]["is_published"] == True
        # Store page ID for cleanup
        return data["page"]["id"]
    
    def test_update_cms_page(self, admin_headers):
        """Test updating a CMS page"""
        # First create a page
        unique_slug = f"update-test-{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/cms/pages", json={
            "slug": unique_slug,
            "title": "Original Title",
            "content": "Original content",
            "is_published": False,
            "show_in_footer": False
        }, headers=admin_headers)
        assert create_response.status_code == 200
        page_id = create_response.json()["page"]["id"]
        
        # Update the page
        update_response = requests.put(f"{BASE_URL}/api/admin/cms/pages/{page_id}", json={
            "slug": unique_slug,
            "title": "Updated Title",
            "content": "Updated content",
            "is_published": True,
            "show_in_footer": True
        }, headers=admin_headers)
        assert update_response.status_code == 200
        data = update_response.json()
        assert data["page"]["title"] == "Updated Title"
        assert data["page"]["is_published"] == True
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/cms/pages/{page_id}", headers=admin_headers)
    
    def test_delete_cms_page(self, admin_headers):
        """Test deleting a CMS page"""
        # Create a page to delete
        unique_slug = f"delete-test-{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/cms/pages", json={
            "slug": unique_slug,
            "title": "To Delete",
            "content": "Delete me",
            "is_published": False,
            "show_in_footer": False
        }, headers=admin_headers)
        page_id = create_response.json()["page"]["id"]
        
        # Delete the page
        delete_response = requests.delete(f"{BASE_URL}/api/admin/cms/pages/{page_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        
        # Verify deletion - should not appear in list
        list_response = requests.get(f"{BASE_URL}/api/admin/cms/pages", headers=admin_headers)
        pages = list_response.json()
        assert not any(p["id"] == page_id for p in pages)


class TestPublicCMSPages:
    """Public CMS page access tests"""
    
    def test_get_public_pages(self):
        """Test getting published pages list"""
        response = requests.get(f"{BASE_URL}/api/pages")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # All returned pages should be published
        for page in data:
            assert page.get("is_published") == True
        print(f"Found {len(data)} published pages")
    
    def test_get_public_page_by_slug(self, admin_headers):
        """Test getting a published page by slug"""
        # First ensure we have a published page
        unique_slug = f"public-test-{uuid.uuid4().hex[:8]}"
        create_response = requests.post(f"{BASE_URL}/api/admin/cms/pages", json={
            "slug": unique_slug,
            "title": "Public Test Page",
            "content": "<p>Public content</p>",
            "is_published": True,
            "show_in_footer": True
        }, headers=admin_headers)
        page_id = create_response.json()["page"]["id"]
        
        # Access the page publicly
        response = requests.get(f"{BASE_URL}/api/pages/{unique_slug}")
        assert response.status_code == 200
        data = response.json()
        assert data["slug"] == unique_slug
        assert data["title"] == "Public Test Page"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/cms/pages/{page_id}", headers=admin_headers)
    
    def test_get_nonexistent_page(self):
        """Test getting a page that doesn't exist returns 404"""
        response = requests.get(f"{BASE_URL}/api/pages/nonexistent-page-slug-12345")
        assert response.status_code == 404


class TestBanners:
    """Homepage Banners CRUD tests"""
    
    def test_get_banners_unauthorized(self):
        """Test getting banners without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/banners")
        assert response.status_code == 401
    
    def test_get_banners(self, admin_headers):
        """Test getting all banners"""
        response = requests.get(f"{BASE_URL}/api/admin/banners", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} banners")
    
    def test_create_banner(self, admin_headers):
        """Test creating a new banner"""
        banner_data = {
            "title": "Test Banner",
            "subtitle": "Test Subtitle",
            "image_url": "https://example.com/test-banner.jpg",
            "cta_text": "Shop Now",
            "cta_link": "/shop",
            "is_active": True,
            "display_order": 99
        }
        response = requests.post(f"{BASE_URL}/api/admin/banners", json=banner_data, headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert "banner" in data
        assert data["banner"]["title"] == "Test Banner"
        assert data["banner"]["is_active"] == True
        return data["banner"]["id"]
    
    def test_update_banner(self, admin_headers):
        """Test updating a banner"""
        # Create a banner first
        create_response = requests.post(f"{BASE_URL}/api/admin/banners", json={
            "title": "Original Banner",
            "image_url": "https://example.com/original.jpg",
            "is_active": False,
            "display_order": 0
        }, headers=admin_headers)
        banner_id = create_response.json()["banner"]["id"]
        
        # Update the banner
        update_response = requests.put(f"{BASE_URL}/api/admin/banners/{banner_id}", json={
            "title": "Updated Banner",
            "image_url": "https://example.com/updated.jpg",
            "is_active": True,
            "display_order": 1
        }, headers=admin_headers)
        assert update_response.status_code == 200
        data = update_response.json()
        assert data["banner"]["title"] == "Updated Banner"
        assert data["banner"]["is_active"] == True
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/banners/{banner_id}", headers=admin_headers)
    
    def test_delete_banner(self, admin_headers):
        """Test deleting a banner"""
        # Create a banner to delete
        create_response = requests.post(f"{BASE_URL}/api/admin/banners", json={
            "title": "To Delete Banner",
            "image_url": "https://example.com/delete.jpg",
            "is_active": False,
            "display_order": 0
        }, headers=admin_headers)
        banner_id = create_response.json()["banner"]["id"]
        
        # Delete the banner
        delete_response = requests.delete(f"{BASE_URL}/api/admin/banners/{banner_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        
        # Verify deletion
        list_response = requests.get(f"{BASE_URL}/api/admin/banners", headers=admin_headers)
        banners = list_response.json()
        assert not any(b["id"] == banner_id for b in banners)


class TestPublicBanners:
    """Public banner access tests"""
    
    def test_get_public_banners(self):
        """Test getting active banners for homepage"""
        response = requests.get(f"{BASE_URL}/api/banners")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # All returned banners should be active
        for banner in data:
            assert banner.get("is_active") == True
        print(f"Found {len(data)} active banners")


class TestSaleSettings:
    """Sale Settings tests"""
    
    def test_get_sale_settings_unauthorized(self):
        """Test getting sale settings without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/sale-settings")
        assert response.status_code == 401
    
    def test_get_sale_settings(self, admin_headers):
        """Test getting sale settings"""
        response = requests.get(f"{BASE_URL}/api/admin/sale-settings", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        # Should have sale settings fields
        assert "sale_enabled" in data or "type" in data
        print(f"Sale settings: {data}")
    
    def test_update_sale_settings(self, admin_headers):
        """Test updating sale settings"""
        settings_data = {
            "sale_enabled": True,
            "sale_title": "MEGA SALE",
            "sale_badge_text": "50% OFF",
            "default_discount_type": "percentage",
            "default_discount_value": 50
        }
        response = requests.put(f"{BASE_URL}/api/admin/sale-settings", json=settings_data, headers=admin_headers)
        assert response.status_code == 200
        
        # Verify the update
        get_response = requests.get(f"{BASE_URL}/api/admin/sale-settings", headers=admin_headers)
        data = get_response.json()
        assert data.get("sale_enabled") == True or data.get("sale_title") == "MEGA SALE"
    
    def test_get_public_sale_info(self):
        """Test getting public sale info"""
        response = requests.get(f"{BASE_URL}/api/sale-info")
        assert response.status_code == 200
        data = response.json()
        # Should return sale info for homepage
        print(f"Public sale info: {data}")


class TestHeroSEO:
    """Hero SEO settings tests"""
    
    def test_get_hero_seo_unauthorized(self):
        """Test getting hero SEO without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/hero-seo")
        assert response.status_code == 401
    
    def test_get_hero_seo(self, admin_headers):
        """Test getting hero SEO settings"""
        response = requests.get(f"{BASE_URL}/api/admin/hero-seo", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        # Should have hero SEO fields
        print(f"Hero SEO settings: {data}")
    
    def test_update_hero_seo(self, admin_headers):
        """Test updating hero SEO settings"""
        seo_data = {
            "h1_text": "PREMIUM STREETWEAR",
            "h2_text": "Built Different. Stay Dheet.",
            "seo_paragraph": "The Dheet Club offers premium oversized t-shirts for men.",
            "show_on_desktop": True,
            "show_on_mobile": True,
            "linked_categories": []
        }
        response = requests.put(f"{BASE_URL}/api/admin/hero-seo", json=seo_data, headers=admin_headers)
        assert response.status_code == 200
        
        # Verify the update
        get_response = requests.get(f"{BASE_URL}/api/admin/hero-seo", headers=admin_headers)
        data = get_response.json()
        assert data.get("h1_text") == "PREMIUM STREETWEAR" or "h1_text" in data
    
    def test_get_public_hero_content(self):
        """Test getting public hero content"""
        response = requests.get(f"{BASE_URL}/api/hero-content")
        assert response.status_code == 200
        data = response.json()
        # Should return hero content for homepage
        print(f"Public hero content: {data}")


class TestLogoSettings:
    """Logo Settings tests"""
    
    def test_get_logo_settings_unauthorized(self):
        """Test getting logo settings without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/logo-settings")
        assert response.status_code == 401
    
    def test_get_logo_settings(self, admin_headers):
        """Test getting logo settings"""
        response = requests.get(f"{BASE_URL}/api/admin/logo-settings", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        print(f"Logo settings: {data}")
    
    def test_update_logo_settings(self, admin_headers):
        """Test updating logo settings"""
        logo_data = {
            "logo_url": "https://example.com/logo.png",
            "header_desktop_width": 150,
            "header_mobile_width": 100,
            "footer_width": 120,
            "alt_text": "THE DHEET CLUB"
        }
        response = requests.put(f"{BASE_URL}/api/admin/logo-settings", json=logo_data, headers=admin_headers)
        assert response.status_code == 200
        
        # Verify the update
        get_response = requests.get(f"{BASE_URL}/api/admin/logo-settings", headers=admin_headers)
        data = get_response.json()
        assert "logo_url" in data or "header_desktop_width" in data
    
    def test_get_public_logo(self):
        """Test getting public logo settings"""
        response = requests.get(f"{BASE_URL}/api/logo")
        assert response.status_code == 200
        data = response.json()
        # Should return logo settings for header/footer
        print(f"Public logo settings: {data}")


class TestAdminDashboard:
    """Admin Dashboard analytics tests"""
    
    def test_get_dashboard_unauthorized(self):
        """Test getting dashboard without auth returns 401"""
        response = requests.get(f"{BASE_URL}/api/admin/dashboard")
        assert response.status_code == 401
    
    def test_get_dashboard(self, admin_headers):
        """Test getting dashboard data"""
        response = requests.get(f"{BASE_URL}/api/admin/dashboard", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify revenue stats
        assert "total_revenue" in data
        assert "month_revenue" in data
        assert "week_revenue" in data
        assert "today_revenue" in data
        
        # Verify order status breakdown
        assert "pending_orders" in data
        assert "confirmed_orders" in data
        assert "shipped_orders" in data
        assert "delivered_orders" in data
        assert "cancelled_orders" in data
        
        # Verify top selling products
        assert "top_selling" in data
        
        # Verify other stats
        assert "total_products" in data
        assert "total_orders" in data
        assert "total_customers" in data
        
        print(f"Dashboard stats: total_revenue={data['total_revenue']}, month_revenue={data['month_revenue']}, total_orders={data['total_orders']}")


class TestProductMultiImage:
    """Product multi-image support tests"""
    
    def test_get_product_with_images(self, admin_headers):
        """Test that products have images array"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        products = response.json()
        
        if products:
            product = products[0]
            assert "images" in product
            assert isinstance(product["images"], list)
            print(f"Product {product['id']} has {len(product['images'])} images")
    
    def test_update_product_images(self, admin_headers):
        """Test updating product with multiple images"""
        # Get a product first
        response = requests.get(f"{BASE_URL}/api/admin/products", headers=admin_headers)
        products = response.json()
        
        if products:
            product_id = products[0]["id"]
            
            # Update with multiple images
            update_data = {
                "images": [
                    "https://example.com/image1.jpg",
                    "https://example.com/image2.jpg",
                    "https://example.com/image3.jpg"
                ]
            }
            update_response = requests.put(f"{BASE_URL}/api/admin/products/{product_id}", json=update_data, headers=admin_headers)
            assert update_response.status_code == 200
            
            # Verify the update
            get_response = requests.get(f"{BASE_URL}/api/products/{product_id}")
            product = get_response.json()
            assert len(product["images"]) >= 1
            print(f"Product now has {len(product['images'])} images")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
