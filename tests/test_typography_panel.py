"""
Typography Control Panel API Tests
Tests for Premium Fonts & Typography Control System
- Typography settings CRUD
- Font library and presets
- Custom font upload
- Public typography endpoint
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"


class TestTypographyAPIs:
    """Typography API endpoint tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup admin authentication"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.token = response.json().get("token")
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    # ============= Typography Settings Tests =============
    
    def test_get_typography_settings(self):
        """GET /api/admin/typography - Returns typography settings"""
        response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert response.status_code == 200, f"Failed to get typography settings: {response.text}"
        
        data = response.json()
        # Verify structure
        assert "primary_font" in data, "Missing primary_font"
        assert "secondary_font" in data, "Missing secondary_font"
        assert "sections" in data, "Missing sections"
        
        # Verify sections exist
        sections = data.get("sections", {})
        expected_sections = ["headings", "body", "buttons", "navigation", "product_title", 
                           "product_price", "announcement", "banner", "footer"]
        for section in expected_sections:
            assert section in sections, f"Missing section: {section}"
        
        print(f"✓ Typography settings retrieved with {len(sections)} sections")
    
    def test_typography_section_structure(self):
        """Verify each section has required typography properties"""
        response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        sections = data.get("sections", {})
        
        required_props = ["family", "weight", "letter_spacing", "line_height", "text_transform"]
        device_sizes = ["size_desktop", "size_tablet", "size_mobile"]
        
        for section_name, section_data in sections.items():
            for prop in required_props:
                assert prop in section_data, f"Section '{section_name}' missing '{prop}'"
            for size in device_sizes:
                assert size in section_data, f"Section '{section_name}' missing '{size}'"
        
        print(f"✓ All {len(sections)} sections have required typography properties")
    
    def test_update_typography_settings(self):
        """PUT /api/admin/typography - Updates typography settings"""
        # Get current settings
        get_response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert get_response.status_code == 200
        current_settings = get_response.json()
        
        # Update primary font
        updated_settings = {
            **current_settings,
            "primary_font": "Bebas Neue",
            "active_preset": "streetwear"
        }
        
        response = requests.put(f"{BASE_URL}/api/admin/typography", 
                               json=updated_settings, headers=self.headers)
        assert response.status_code == 200, f"Failed to update typography: {response.text}"
        
        # Verify update
        verify_response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert verify_response.status_code == 200
        verified_data = verify_response.json()
        assert verified_data.get("primary_font") == "Bebas Neue"
        assert verified_data.get("active_preset") == "streetwear"
        
        # Restore original settings
        requests.put(f"{BASE_URL}/api/admin/typography", json=current_settings, headers=self.headers)
        
        print("✓ Typography settings updated and verified")
    
    # ============= Font Library Tests =============
    
    def test_get_font_library(self):
        """GET /api/admin/font-library - Returns font categories"""
        response = requests.get(f"{BASE_URL}/api/admin/font-library", headers=self.headers)
        assert response.status_code == 200, f"Failed to get font library: {response.text}"
        
        data = response.json()
        expected_categories = ["luxury", "minimal", "streetwear", "editorial", "clean", "default"]
        
        for category in expected_categories:
            assert category in data, f"Missing font category: {category}"
            fonts = data[category]
            assert isinstance(fonts, list), f"Category '{category}' should be a list"
            assert len(fonts) > 0, f"Category '{category}' should have fonts"
            
            # Verify font structure
            for font in fonts:
                assert "family" in font, f"Font missing 'family' in {category}"
                assert "weights" in font, f"Font missing 'weights' in {category}"
        
        total_fonts = sum(len(fonts) for fonts in data.values())
        print(f"✓ Font library has {len(data)} categories with {total_fonts} total fonts")
    
    def test_font_library_contains_premium_fonts(self):
        """Verify font library contains expected premium fonts"""
        response = requests.get(f"{BASE_URL}/api/admin/font-library", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        
        # Expected fonts by category
        expected_fonts = {
            "luxury": ["Playfair Display", "Cormorant Garamond"],
            "streetwear": ["Bebas Neue", "Oswald", "Anton"],
            "minimal": ["Inter", "Poppins", "DM Sans"],
            "editorial": ["Libre Baskerville", "Lora"],
            "clean": ["Work Sans", "Source Sans 3"],
            "default": ["Syne", "Manrope"]
        }
        
        for category, expected in expected_fonts.items():
            if category in data:
                font_families = [f["family"] for f in data[category]]
                for font in expected:
                    assert font in font_families, f"Missing font '{font}' in {category}"
        
        print("✓ All expected premium fonts present in library")
    
    # ============= Font Presets Tests =============
    
    def test_get_font_presets(self):
        """GET /api/admin/font-presets - Returns font presets"""
        response = requests.get(f"{BASE_URL}/api/admin/font-presets", headers=self.headers)
        assert response.status_code == 200, f"Failed to get font presets: {response.text}"
        
        data = response.json()
        expected_presets = ["luxury", "streetwear", "minimal", "editorial", "default"]
        
        for preset in expected_presets:
            assert preset in data, f"Missing preset: {preset}"
            preset_data = data[preset]
            assert "name" in preset_data, f"Preset '{preset}' missing 'name'"
            assert "primary_font" in preset_data, f"Preset '{preset}' missing 'primary_font'"
            assert "secondary_font" in preset_data, f"Preset '{preset}' missing 'secondary_font'"
        
        print(f"✓ Font presets retrieved: {list(data.keys())}")
    
    def test_preset_structure(self):
        """Verify preset structure includes headings, body, buttons"""
        response = requests.get(f"{BASE_URL}/api/admin/font-presets", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        
        for preset_name, preset in data.items():
            assert "headings" in preset, f"Preset '{preset_name}' missing 'headings'"
            assert "body" in preset, f"Preset '{preset_name}' missing 'body'"
            assert "buttons" in preset, f"Preset '{preset_name}' missing 'buttons'"
            
            # Verify headings structure
            headings = preset.get("headings", {})
            assert "family" in headings, f"Preset '{preset_name}' headings missing 'family'"
            assert "weight" in headings, f"Preset '{preset_name}' headings missing 'weight'"
        
        print(f"✓ All {len(data)} presets have correct structure")
    
    # ============= Public Typography Endpoint Tests =============
    
    def test_public_typography_endpoint(self):
        """GET /api/typography - Public endpoint returns typography for frontend"""
        response = requests.get(f"{BASE_URL}/api/typography")
        assert response.status_code == 200, f"Failed to get public typography: {response.text}"
        
        data = response.json()
        assert "primary_font" in data, "Public typography missing primary_font"
        assert "secondary_font" in data, "Public typography missing secondary_font"
        assert "sections" in data, "Public typography missing sections"
        
        print("✓ Public typography endpoint working")
    
    def test_public_fonts_endpoint(self):
        """GET /api/fonts - Returns active fonts for frontend loading"""
        response = requests.get(f"{BASE_URL}/api/fonts")
        assert response.status_code == 200, f"Failed to get fonts: {response.text}"
        
        data = response.json()
        assert "fonts" in data, "Missing 'fonts' key"
        fonts = data["fonts"]
        assert isinstance(fonts, list), "Fonts should be a list"
        assert len(fonts) >= 2, "Should have at least 2 fonts (primary and secondary)"
        
        print(f"✓ Public fonts endpoint returns: {fonts}")
    
    # ============= Custom Font Tests =============
    
    def test_custom_font_upload(self):
        """POST /api/admin/custom-fonts - Upload custom font"""
        font_data = {
            "family": "TEST_CustomFont",
            "weights": ["400", "700"],
            "style": "Test custom font",
            "files": {"400": "base64_encoded_font_data_here"}
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/custom-fonts", 
                                json=font_data, headers=self.headers)
        assert response.status_code == 200, f"Failed to upload custom font: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response missing font id"
        font_id = data["id"]
        
        # Cleanup - delete the test font
        delete_response = requests.delete(f"{BASE_URL}/api/admin/custom-fonts/{font_id}", 
                                         headers=self.headers)
        assert delete_response.status_code == 200, "Failed to delete test font"
        
        print(f"✓ Custom font upload and delete working (id: {font_id})")
    
    # ============= Authentication Tests =============
    
    def test_typography_requires_auth(self):
        """Typography admin endpoints require authentication"""
        # Without auth header
        response = requests.get(f"{BASE_URL}/api/admin/typography")
        assert response.status_code == 401, "Should require authentication"
        
        response = requests.get(f"{BASE_URL}/api/admin/font-library")
        assert response.status_code == 401, "Should require authentication"
        
        response = requests.get(f"{BASE_URL}/api/admin/font-presets")
        assert response.status_code == 401, "Should require authentication"
        
        print("✓ Admin typography endpoints require authentication")
    
    def test_public_endpoints_no_auth(self):
        """Public typography endpoints don't require auth"""
        response = requests.get(f"{BASE_URL}/api/typography")
        assert response.status_code == 200, "Public typography should not require auth"
        
        response = requests.get(f"{BASE_URL}/api/fonts")
        assert response.status_code == 200, "Public fonts should not require auth"
        
        print("✓ Public endpoints accessible without auth")


class TestTypographyIntegration:
    """Integration tests for typography system"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup admin authentication"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        self.token = response.json().get("token")
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_apply_preset_updates_settings(self):
        """Applying a preset should update primary/secondary fonts"""
        # Get presets
        presets_response = requests.get(f"{BASE_URL}/api/admin/font-presets", headers=self.headers)
        assert presets_response.status_code == 200
        presets = presets_response.json()
        
        # Get current settings
        settings_response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert settings_response.status_code == 200
        original_settings = settings_response.json()
        
        # Apply luxury preset
        luxury_preset = presets.get("luxury", {})
        updated_settings = {
            **original_settings,
            "active_preset": "luxury",
            "primary_font": luxury_preset.get("primary_font", "Playfair Display"),
            "secondary_font": luxury_preset.get("secondary_font", "Cormorant Garamond")
        }
        
        update_response = requests.put(f"{BASE_URL}/api/admin/typography", 
                                       json=updated_settings, headers=self.headers)
        assert update_response.status_code == 200
        
        # Verify
        verify_response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        verified = verify_response.json()
        assert verified.get("active_preset") == "luxury"
        assert verified.get("primary_font") == luxury_preset.get("primary_font")
        
        # Restore original
        requests.put(f"{BASE_URL}/api/admin/typography", json=original_settings, headers=self.headers)
        
        print("✓ Preset application updates typography settings correctly")
    
    def test_section_font_update(self):
        """Update individual section typography"""
        # Get current settings
        response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert response.status_code == 200
        settings = response.json()
        
        # Update headings section
        original_headings = settings.get("sections", {}).get("headings", {}).copy()
        settings["sections"]["headings"]["family"] = "Anton"
        settings["sections"]["headings"]["weight"] = "400"
        settings["sections"]["headings"]["size_desktop"] = 56
        
        update_response = requests.put(f"{BASE_URL}/api/admin/typography", 
                                       json=settings, headers=self.headers)
        assert update_response.status_code == 200
        
        # Verify
        verify_response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        verified = verify_response.json()
        headings = verified.get("sections", {}).get("headings", {})
        assert headings.get("family") == "Anton"
        assert headings.get("weight") == "400"
        assert headings.get("size_desktop") == 56
        
        # Restore
        settings["sections"]["headings"] = original_headings
        requests.put(f"{BASE_URL}/api/admin/typography", json=settings, headers=self.headers)
        
        print("✓ Individual section typography updates correctly")
    
    def test_device_specific_sizes(self):
        """Test device-specific font sizes (desktop, tablet, mobile)"""
        response = requests.get(f"{BASE_URL}/api/admin/typography", headers=self.headers)
        assert response.status_code == 200
        settings = response.json()
        
        sections = settings.get("sections", {})
        
        for section_name, section in sections.items():
            desktop = section.get("size_desktop", 0)
            tablet = section.get("size_tablet", 0)
            mobile = section.get("size_mobile", 0)
            
            # Desktop should generally be >= tablet >= mobile
            assert desktop > 0, f"{section_name} desktop size should be > 0"
            assert tablet > 0, f"{section_name} tablet size should be > 0"
            assert mobile > 0, f"{section_name} mobile size should be > 0"
            
            # Banner/headings should have larger desktop sizes
            if section_name in ["banner", "headings"]:
                assert desktop >= tablet, f"{section_name} desktop should be >= tablet"
        
        print("✓ Device-specific font sizes configured correctly")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
