"""
Test Suite for Visual Banner Builder Feature
Tests:
- Banner CRUD operations (Create, Read, Update, Delete)
- Banner media upload endpoint
- Device-specific settings (Desktop/Tablet/Mobile)
- Container, Media, Text, CTA settings
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"

class TestBannerBuilderAPI:
    """Test Banner Builder API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.token = response.json().get("token")
        self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        
        # Store created banner IDs for cleanup
        self.created_banner_ids = []
        yield
        
        # Cleanup - delete test banners
        for banner_id in self.created_banner_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/admin/banners/{banner_id}")
            except:
                pass
    
    def test_admin_login(self):
        """Test admin login works"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        print("✓ Admin login successful")
    
    def test_get_banners_empty_or_list(self):
        """Test GET /api/admin/banners returns list"""
        response = self.session.get(f"{BASE_URL}/api/admin/banners")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ GET /api/admin/banners returns list with {len(data)} banners")
    
    def test_create_banner(self):
        """Test POST /api/admin/banners creates a new banner"""
        test_banner = {
            "id": f"banner_{uuid.uuid4().hex[:8]}",
            "name": "TEST_Banner_" + uuid.uuid4().hex[:6],
            "is_active": True,
            "priority": 1,
            "container": {
                "desktop": {"height": 500, "heightUnit": "px", "width": 100, "widthUnit": "%", "minHeight": 300, "maxHeight": 800},
                "tablet": {"height": 400, "heightUnit": "px", "width": 100, "widthUnit": "%", "minHeight": 250, "maxHeight": 600},
                "mobile": {"height": 300, "heightUnit": "px", "width": 100, "widthUnit": "%", "minHeight": 200, "maxHeight": 500},
                "overflow": "hidden",
                "backgroundColor": "#0E0E0E"
            },
            "media": {
                "type": "image",
                "desktop": {"url": "", "objectFit": "cover", "focalPointX": 50, "focalPointY": 50},
                "tablet": {"url": "", "objectFit": "cover", "focalPointX": 50, "focalPointY": 50},
                "mobile": {"url": "", "objectFit": "cover", "focalPointX": 50, "focalPointY": 50},
                "video": {"autoplay": True, "muted": True, "loop": True, "playsinline": True, "poster": "", "fallbackImage": ""},
                "lazyLoad": True
            },
            "elements": [
                {
                    "id": "heading",
                    "type": "heading",
                    "content": "TEST BANNER HEADING",
                    "desktop": {
                        "visible": True,
                        "anchor": "middle-center",
                        "offsetX": 0, "offsetY": -40, "offsetXUnit": "px", "offsetYUnit": "px",
                        "fontSize": 48, "fontWeight": "700", "fontFamily": "Syne",
                        "color": "#FFFFFF", "textAlign": "center",
                        "letterSpacing": "0.1em", "lineHeight": 1.1,
                        "textTransform": "uppercase",
                        "rotation": 0, "zIndex": 10,
                        "padding": {"top": 0, "right": 0, "bottom": 0, "left": 0},
                        "margin": {"top": 0, "right": 0, "bottom": 0, "left": 0}
                    },
                    "tablet": {
                        "visible": True,
                        "anchor": "middle-center",
                        "offsetX": 0, "offsetY": -30, "offsetXUnit": "px", "offsetYUnit": "px",
                        "fontSize": 36, "fontWeight": "700", "fontFamily": "Syne",
                        "color": "#FFFFFF", "textAlign": "center",
                        "letterSpacing": "0.1em", "lineHeight": 1.1,
                        "textTransform": "uppercase",
                        "rotation": 0, "zIndex": 10,
                        "padding": {"top": 0, "right": 0, "bottom": 0, "left": 0},
                        "margin": {"top": 0, "right": 0, "bottom": 0, "left": 0}
                    },
                    "mobile": {
                        "visible": True,
                        "anchor": "middle-center",
                        "offsetX": 0, "offsetY": -20, "offsetXUnit": "px", "offsetYUnit": "px",
                        "fontSize": 24, "fontWeight": "700", "fontFamily": "Syne",
                        "color": "#FFFFFF", "textAlign": "center",
                        "letterSpacing": "0.05em", "lineHeight": 1.1,
                        "textTransform": "uppercase",
                        "rotation": 0, "zIndex": 10,
                        "padding": {"top": 0, "right": 20, "bottom": 0, "left": 20},
                        "margin": {"top": 0, "right": 0, "bottom": 0, "left": 0}
                    }
                }
            ],
            "cta": {
                "type": "collection",
                "text": "SHOP NOW",
                "targetId": "",
                "externalUrl": "",
                "openInNewTab": False,
                "desktop": {
                    "visible": True,
                    "anchor": "middle-center",
                    "offsetX": 0, "offsetY": 80, "offsetXUnit": "px", "offsetYUnit": "px",
                    "fontSize": 14, "fontWeight": "700", "fontFamily": "Manrope",
                    "backgroundColor": "#FFFFFF", "textColor": "#0E0E0E",
                    "borderColor": "#FFFFFF", "borderWidth": 2, "borderRadius": 0,
                    "paddingX": 32, "paddingY": 16,
                    "hoverBackgroundColor": "transparent", "hoverTextColor": "#FFFFFF",
                    "letterSpacing": "0.2em",
                    "zIndex": 10
                },
                "tablet": {
                    "visible": True,
                    "anchor": "middle-center",
                    "offsetX": 0, "offsetY": 60, "offsetXUnit": "px", "offsetYUnit": "px",
                    "fontSize": 13, "fontWeight": "700", "fontFamily": "Manrope",
                    "backgroundColor": "#FFFFFF", "textColor": "#0E0E0E",
                    "borderColor": "#FFFFFF", "borderWidth": 2, "borderRadius": 0,
                    "paddingX": 28, "paddingY": 14,
                    "hoverBackgroundColor": "transparent", "hoverTextColor": "#FFFFFF",
                    "letterSpacing": "0.15em",
                    "zIndex": 10
                },
                "mobile": {
                    "visible": True,
                    "anchor": "middle-center",
                    "offsetX": 0, "offsetY": 50, "offsetXUnit": "px", "offsetYUnit": "px",
                    "fontSize": 12, "fontWeight": "700", "fontFamily": "Manrope",
                    "backgroundColor": "#FFFFFF", "textColor": "#0E0E0E",
                    "borderColor": "#FFFFFF", "borderWidth": 2, "borderRadius": 0,
                    "paddingX": 24, "paddingY": 12,
                    "hoverBackgroundColor": "transparent", "hoverTextColor": "#FFFFFF",
                    "letterSpacing": "0.1em",
                    "zIndex": 10
                }
            }
        }
        
        response = self.session.post(f"{BASE_URL}/api/admin/banners", json=test_banner)
        assert response.status_code == 200, f"Create banner failed: {response.text}"
        data = response.json()
        assert "id" in data
        assert "banner" in data
        
        # Store for cleanup
        self.created_banner_ids.append(data["id"])
        print(f"✓ POST /api/admin/banners created banner with id: {data['id']}")
        return data["id"]
    
    def test_update_banner(self):
        """Test PUT /api/admin/banners/{id} updates a banner"""
        # First create a banner
        banner_id = self.test_create_banner()
        
        # Update the banner
        update_data = {
            "name": "TEST_Updated_Banner",
            "is_active": False,
            "container": {
                "desktop": {"height": 600, "heightUnit": "px", "width": 100, "widthUnit": "%", "minHeight": 400, "maxHeight": 900},
                "tablet": {"height": 450, "heightUnit": "px", "width": 100, "widthUnit": "%", "minHeight": 300, "maxHeight": 700},
                "mobile": {"height": 350, "heightUnit": "px", "width": 100, "widthUnit": "%", "minHeight": 250, "maxHeight": 600},
                "overflow": "hidden",
                "backgroundColor": "#1A1A1A"
            }
        }
        
        response = self.session.put(f"{BASE_URL}/api/admin/banners/{banner_id}", json=update_data)
        assert response.status_code == 200, f"Update banner failed: {response.text}"
        data = response.json()
        assert "banner" in data
        assert data["banner"]["name"] == "TEST_Updated_Banner"
        print(f"✓ PUT /api/admin/banners/{banner_id} updated banner successfully")
    
    def test_delete_banner(self):
        """Test DELETE /api/admin/banners/{id} deletes a banner"""
        # First create a banner
        banner_id = self.test_create_banner()
        
        # Delete the banner
        response = self.session.delete(f"{BASE_URL}/api/admin/banners/{banner_id}")
        assert response.status_code == 200, f"Delete banner failed: {response.text}"
        
        # Remove from cleanup list since it's already deleted
        if banner_id in self.created_banner_ids:
            self.created_banner_ids.remove(banner_id)
        
        # Verify it's deleted
        response = self.session.get(f"{BASE_URL}/api/admin/banners")
        banners = response.json()
        assert not any(b.get("id") == banner_id for b in banners)
        print(f"✓ DELETE /api/admin/banners/{banner_id} deleted banner successfully")
    
    def test_banner_media_upload_endpoint_exists(self):
        """Test POST /api/admin/banner-media/upload endpoint exists"""
        # Test with empty request to verify endpoint exists
        response = self.session.post(f"{BASE_URL}/api/admin/banner-media/upload")
        # Should return 422 (validation error) not 404
        assert response.status_code in [422, 400], f"Banner media upload endpoint should exist, got: {response.status_code}"
        print("✓ POST /api/admin/banner-media/upload endpoint exists")
    
    def test_public_banners_api(self):
        """Test GET /api/banners returns active banners"""
        response = requests.get(f"{BASE_URL}/api/banners")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ GET /api/banners (public) returns list with {len(data)} active banners")
    
    def test_banner_with_device_settings(self):
        """Test banner creation with device-specific settings"""
        test_banner = {
            "name": "TEST_Device_Banner_" + uuid.uuid4().hex[:6],
            "is_active": True,
            "priority": 1,
            "container": {
                "desktop": {"height": 600, "heightUnit": "px", "width": 100, "widthUnit": "%"},
                "tablet": {"height": 400, "heightUnit": "px", "width": 100, "widthUnit": "%"},
                "mobile": {"height": 250, "heightUnit": "vh", "width": 100, "widthUnit": "%"},
                "backgroundColor": "#000000"
            },
            "media": {
                "type": "image",
                "desktop": {"url": "https://example.com/desktop.jpg", "objectFit": "cover"},
                "tablet": {"url": "https://example.com/tablet.jpg", "objectFit": "contain"},
                "mobile": {"url": "https://example.com/mobile.jpg", "objectFit": "fill"}
            },
            "elements": [],
            "cta": {
                "type": "none",
                "text": "",
                "desktop": {"visible": False},
                "tablet": {"visible": False},
                "mobile": {"visible": False}
            }
        }
        
        response = self.session.post(f"{BASE_URL}/api/admin/banners", json=test_banner)
        assert response.status_code == 200, f"Create banner with device settings failed: {response.text}"
        data = response.json()
        self.created_banner_ids.append(data["id"])
        
        # Verify device-specific settings are saved
        assert "banner" in data
        banner = data["banner"]
        assert banner["container"]["desktop"]["height"] == 600
        assert banner["container"]["tablet"]["height"] == 400
        assert banner["container"]["mobile"]["heightUnit"] == "vh"
        print("✓ Banner with device-specific settings created successfully")
    
    def test_banner_with_cta_settings(self):
        """Test banner creation with CTA settings"""
        test_banner = {
            "name": "TEST_CTA_Banner_" + uuid.uuid4().hex[:6],
            "is_active": True,
            "priority": 1,
            "container": {
                "desktop": {"height": 500, "heightUnit": "px", "width": 100, "widthUnit": "%"},
                "tablet": {"height": 400, "heightUnit": "px", "width": 100, "widthUnit": "%"},
                "mobile": {"height": 300, "heightUnit": "px", "width": 100, "widthUnit": "%"},
                "backgroundColor": "#0E0E0E"
            },
            "media": {"type": "image", "desktop": {}, "tablet": {}, "mobile": {}},
            "elements": [],
            "cta": {
                "type": "external",
                "text": "VISIT SITE",
                "targetId": "",
                "externalUrl": "https://example.com",
                "openInNewTab": True,
                "desktop": {
                    "visible": True,
                    "anchor": "bottom-center",
                    "backgroundColor": "#FF0000",
                    "textColor": "#FFFFFF"
                },
                "tablet": {"visible": True},
                "mobile": {"visible": True}
            }
        }
        
        response = self.session.post(f"{BASE_URL}/api/admin/banners", json=test_banner)
        assert response.status_code == 200, f"Create banner with CTA failed: {response.text}"
        data = response.json()
        self.created_banner_ids.append(data["id"])
        
        # Verify CTA settings
        banner = data["banner"]
        assert banner["cta"]["type"] == "external"
        assert banner["cta"]["externalUrl"] == "https://example.com"
        assert banner["cta"]["openInNewTab"] == True
        print("✓ Banner with CTA settings created successfully")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
