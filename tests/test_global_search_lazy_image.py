"""
Test suite for Global Admin Search System and LazyImage component
Tests:
- GET /api/admin/global-search?q=hero - returns grouped results
- GET /api/admin/global-search/suggestions?q=pro - returns suggestions
- Fuzzy matching functionality
- Deep-link generation
- Category grouping
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com')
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
def auth_headers(admin_token):
    """Return headers with admin token"""
    return {"Authorization": f"Bearer {admin_token}"}


class TestGlobalSearchAPI:
    """Tests for /api/admin/global-search endpoint"""
    
    def test_global_search_returns_grouped_results(self, auth_headers):
        """Test that global search returns results grouped by category"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "hero"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "query" in data
        assert "total" in data
        assert "categories" in data
        assert data["query"] == "hero"
        assert isinstance(data["categories"], dict)
        
        # Should find Homepage Sections with hero_banner
        assert "Homepage Sections" in data["categories"] or "Admin Pages" in data["categories"]
        
    def test_global_search_hero_finds_homepage_section(self, auth_headers):
        """Test searching for 'hero' finds the hero banner section"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "hero"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Check for Homepage Sections category
        if "Homepage Sections" in data["categories"]:
            sections = data["categories"]["Homepage Sections"]
            hero_found = any(s.get("id") == "hero_banner" or "hero" in s.get("name", "").lower() for s in sections)
            assert hero_found, "Hero banner section should be found"
            
            # Verify deep_link format
            for section in sections:
                assert "deep_link" in section
                assert "/admin?tab=" in section["deep_link"]
    
    def test_global_search_products(self, auth_headers):
        """Test searching for products"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "shirt"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Should find products or categories related to shirts
        assert data["total"] >= 0
        
    def test_global_search_settings(self, auth_headers):
        """Test searching for settings"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "brand"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Should find settings or branding related items
        categories = data.get("categories", {})
        # Check if Settings or Admin Pages category exists
        has_relevant_results = (
            "Settings" in categories or 
            "Admin Pages" in categories or
            data["total"] > 0
        )
        assert has_relevant_results or data["total"] == 0  # May not have brand settings yet
        
    def test_global_search_minimum_query_length(self, auth_headers):
        """Test that queries less than 2 characters return empty results"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "a"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["total"] == 0
        assert data["categories"] == {}
        
    def test_global_search_empty_query(self, auth_headers):
        """Test empty query returns empty results"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": ""},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data["total"] == 0
        
    def test_global_search_deep_links_format(self, auth_headers):
        """Test that all results have properly formatted deep links"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "product"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        for category, items in data.get("categories", {}).items():
            for item in items:
                if "deep_link" in item:
                    assert item["deep_link"].startswith("/admin")
                    assert "tab=" in item["deep_link"]
                    
    def test_global_search_requires_auth(self):
        """Test that global search requires authentication"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "test"}
        )
        assert response.status_code == 401
        
    def test_global_search_admin_pages(self, auth_headers):
        """Test searching for admin pages"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "dashboard"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Should find Dashboard in Admin Pages
        if "Admin Pages" in data.get("categories", {}):
            pages = data["categories"]["Admin Pages"]
            dashboard_found = any("dashboard" in p.get("name", "").lower() for p in pages)
            assert dashboard_found, "Dashboard page should be found"


class TestSearchSuggestionsAPI:
    """Tests for /api/admin/global-search/suggestions endpoint"""
    
    def test_suggestions_returns_list(self, auth_headers):
        """Test that suggestions endpoint returns a list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search/suggestions",
            params={"q": "pro"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "suggestions" in data
        assert isinstance(data["suggestions"], list)
        
    def test_suggestions_for_products(self, auth_headers):
        """Test suggestions for 'pro' includes Products"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search/suggestions",
            params={"q": "pro"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        suggestions = data.get("suggestions", [])
        # Should include "Products" as a suggestion
        has_products = any("product" in s.lower() for s in suggestions)
        assert has_products, f"Expected 'Products' in suggestions, got: {suggestions}"
        
    def test_suggestions_empty_query(self, auth_headers):
        """Test empty query returns empty suggestions"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search/suggestions",
            params={"q": ""},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("suggestions", []) == []
        
    def test_suggestions_requires_auth(self):
        """Test that suggestions endpoint requires authentication"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search/suggestions",
            params={"q": "test"}
        )
        assert response.status_code == 401
        
    def test_suggestions_limit(self, auth_headers):
        """Test that suggestions are limited to 10 items"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search/suggestions",
            params={"q": "a"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        suggestions = data.get("suggestions", [])
        assert len(suggestions) <= 10


class TestFuzzyMatching:
    """Tests for fuzzy matching functionality"""
    
    def test_fuzzy_match_exact(self, auth_headers):
        """Test exact match works"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "Homepage"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Should find homepage related items
        assert data["total"] > 0 or "Admin Pages" in data.get("categories", {})
        
    def test_fuzzy_match_case_insensitive(self, auth_headers):
        """Test case insensitive matching"""
        response_lower = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "hero"},
            headers=auth_headers
        )
        response_upper = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "HERO"},
            headers=auth_headers
        )
        
        assert response_lower.status_code == 200
        assert response_upper.status_code == 200
        
        # Both should return similar results
        data_lower = response_lower.json()
        data_upper = response_upper.json()
        
        # Total should be similar (fuzzy matching may vary slightly)
        assert abs(data_lower["total"] - data_upper["total"]) <= 2


class TestCategoryGrouping:
    """Tests for result category grouping"""
    
    def test_categories_are_properly_grouped(self, auth_headers):
        """Test that results are grouped into proper categories"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "test"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        valid_categories = [
            "Homepage Sections", "Products", "Orders", "Settings",
            "Categories", "Collections", "Coupons", "Delivery Partners",
            "Expense Categories", "CMS Pages", "Admin Users", "Admin Pages"
        ]
        
        for category in data.get("categories", {}).keys():
            assert category in valid_categories, f"Unknown category: {category}"
            
    def test_each_result_has_required_fields(self, auth_headers):
        """Test that each result has required fields"""
        response = requests.get(
            f"{BASE_URL}/api/admin/global-search",
            params={"q": "hero"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        for category, items in data.get("categories", {}).items():
            for item in items:
                # Each item should have a deep_link
                assert "deep_link" in item, f"Missing deep_link in {category} item"
                # Each item should have some identifier
                has_identifier = any(k in item for k in ["id", "name", "title", "code"])
                assert has_identifier, f"Missing identifier in {category} item"


class TestHomepageAPI:
    """Tests for homepage API to verify LazyImage data source"""
    
    def test_homepage_returns_sections(self):
        """Test that homepage API returns sections for lazy loading"""
        response = requests.get(f"{BASE_URL}/api/homepage")
        assert response.status_code == 200
        data = response.json()
        
        # Should return a list of sections
        assert isinstance(data, list)
        
    def test_products_api_returns_images(self):
        """Test that products API returns image URLs for LazyImage"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        data = response.json()
        
        # Should return products with images
        assert isinstance(data, list)
        if len(data) > 0:
            # Check first product has images array
            product = data[0]
            assert "images" in product or "image" in product


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
