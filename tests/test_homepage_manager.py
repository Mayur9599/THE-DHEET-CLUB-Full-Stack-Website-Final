"""
Homepage Manager API Tests
Tests for the Homepage Manager - Single Source of Truth for frontend homepage
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com')

class TestHomepageManagerAPIs:
    """Test Homepage Manager CRUD operations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "Mayuronkarstore@9"})
        assert response.status_code == 200, f"Login failed: {response.text}"
        self.token = response.json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"}
    
    def test_get_homepage_sections_public(self):
        """Test public endpoint to get active homepage sections"""
        response = requests.get(f"{BASE_URL}/api/homepage/sections")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Public endpoint returned {len(data)} sections")
    
    def test_get_homepage_sections_admin(self):
        """Test admin endpoint to get all homepage sections (including inactive)"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin endpoint returned {len(data)} sections")
    
    def test_create_homepage_section(self):
        """Test creating a new homepage section"""
        section_data = {
            "type": "banner",
            "name": f"TEST_Banner_{uuid.uuid4().hex[:8]}",
            "is_active": True,
            "container": {
                "desktop": {"height": "50vh", "minHeight": "300px", "maxHeight": "600px"},
                "tablet": {"height": "40vh", "minHeight": "250px"},
                "mobile": {"height": "30vh", "minHeight": "200px"},
                "backgroundColor": "#1a1a1a"
            },
            "spacing": {
                "desktop": {"paddingTop": 20, "paddingRight": 0, "paddingBottom": 20, "paddingLeft": 0},
                "tablet": {"paddingTop": 15, "paddingRight": 0, "paddingBottom": 15, "paddingLeft": 0},
                "mobile": {"paddingTop": 10, "paddingRight": 0, "paddingBottom": 10, "paddingLeft": 0}
            },
            "text": {
                "heading": {
                    "content": "Test Heading",
                    "desktop": {"fontSize": "48px", "fontWeight": "700", "color": "#ffffff", "posX": 50, "posY": 40},
                    "tablet": {"fontSize": "36px", "fontWeight": "700", "color": "#ffffff", "posX": 50, "posY": 40},
                    "mobile": {"fontSize": "28px", "fontWeight": "700", "color": "#ffffff", "posX": 50, "posY": 40}
                },
                "subheading": {
                    "content": "Test Subheading",
                    "desktop": {"fontSize": "18px", "fontWeight": "400", "color": "#cccccc", "posX": 50, "posY": 55}
                }
            },
            "cta": {
                "enabled": True,
                "text": "Shop Now",
                "linkType": "collection",
                "link": "/shop",
                "style": {"backgroundColor": "#ffffff", "textColor": "#000000"}
            }
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/homepage/section", headers=self.headers, json=section_data)
        assert response.status_code == 200
        data = response.json()
        assert "section_id" in data
        assert data["message"] == "Section created"
        
        # Store section_id for cleanup
        self.created_section_id = data["section_id"]
        print(f"✓ Created section: {self.created_section_id}")
        
        # Verify section was created by fetching it
        get_response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        assert get_response.status_code == 200
        sections = get_response.json()
        created_section = next((s for s in sections if s.get("id") == self.created_section_id), None)
        assert created_section is not None, "Created section not found"
        assert created_section["name"] == section_data["name"]
        assert created_section["type"] == "banner"
        print(f"✓ Verified section exists with correct data")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/homepage/section/{self.created_section_id}", headers=self.headers)
    
    def test_update_homepage_section(self):
        """Test updating a homepage section"""
        # First create a section
        create_data = {
            "type": "hero_banner",
            "name": f"TEST_Update_{uuid.uuid4().hex[:8]}",
            "is_active": True
        }
        create_response = requests.post(f"{BASE_URL}/api/admin/homepage/section", headers=self.headers, json=create_data)
        assert create_response.status_code == 200
        section_id = create_response.json()["section_id"]
        
        # Update the section
        update_data = {
            "name": "Updated Section Name",
            "is_active": False,
            "text": {
                "heading": {"content": "Updated Heading"}
            }
        }
        update_response = requests.put(f"{BASE_URL}/api/admin/homepage/section/{section_id}", headers=self.headers, json=update_data)
        assert update_response.status_code == 200
        assert update_response.json()["message"] == "Section updated"
        print(f"✓ Updated section: {section_id}")
        
        # Verify update
        get_response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        sections = get_response.json()
        updated_section = next((s for s in sections if s.get("id") == section_id), None)
        assert updated_section is not None
        assert updated_section["name"] == "Updated Section Name"
        assert updated_section["is_active"] == False
        print(f"✓ Verified section was updated correctly")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/homepage/section/{section_id}", headers=self.headers)
    
    def test_delete_homepage_section(self):
        """Test deleting a homepage section"""
        # First create a section
        create_data = {
            "type": "text_section",
            "name": f"TEST_Delete_{uuid.uuid4().hex[:8]}",
            "is_active": True
        }
        create_response = requests.post(f"{BASE_URL}/api/admin/homepage/section", headers=self.headers, json=create_data)
        assert create_response.status_code == 200
        section_id = create_response.json()["section_id"]
        
        # Delete the section
        delete_response = requests.delete(f"{BASE_URL}/api/admin/homepage/section/{section_id}", headers=self.headers)
        assert delete_response.status_code == 200
        assert delete_response.json()["message"] == "Section deleted"
        print(f"✓ Deleted section: {section_id}")
        
        # Verify deletion
        get_response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        sections = get_response.json()
        deleted_section = next((s for s in sections if s.get("id") == section_id), None)
        assert deleted_section is None, "Section should be deleted"
        print(f"✓ Verified section was deleted")
    
    def test_bulk_save_homepage_sections(self):
        """Test bulk saving all homepage sections"""
        # Get current sections
        get_response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        original_sections = get_response.json()
        
        # Create new sections array with test data
        test_sections = [
            {
                "id": f"test_section_{uuid.uuid4().hex[:8]}",
                "type": "hero_banner",
                "name": "TEST_Bulk_Hero",
                "is_active": True,
                "container": {"desktop": {"height": "80vh"}, "backgroundColor": "#0E0E0E"},
                "text": {"heading": {"content": "Bulk Test Hero"}}
            },
            {
                "id": f"test_section_{uuid.uuid4().hex[:8]}",
                "type": "banner",
                "name": "TEST_Bulk_Banner",
                "is_active": True,
                "container": {"desktop": {"height": "50vh"}, "backgroundColor": "#1a1a1a"},
                "text": {"heading": {"content": "Bulk Test Banner"}}
            }
        ]
        
        # Bulk save
        bulk_response = requests.put(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers, json={"sections": test_sections})
        assert bulk_response.status_code == 200
        assert "Saved 2 sections" in bulk_response.json()["message"]
        print(f"✓ Bulk saved 2 sections")
        
        # Verify bulk save
        verify_response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        saved_sections = verify_response.json()
        assert len(saved_sections) == 2
        assert saved_sections[0]["priority"] == 0
        assert saved_sections[1]["priority"] == 1
        print(f"✓ Verified bulk save with correct priorities")
        
        # Restore original sections
        requests.put(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers, json={"sections": original_sections})
    
    def test_section_types(self):
        """Test creating different section types"""
        section_types = ["hero_banner", "banner", "video_banner", "collection", "product_grid", "text_section", "cta_banner"]
        created_ids = []
        
        for section_type in section_types:
            create_data = {
                "type": section_type,
                "name": f"TEST_{section_type}_{uuid.uuid4().hex[:6]}",
                "is_active": True
            }
            response = requests.post(f"{BASE_URL}/api/admin/homepage/section", headers=self.headers, json=create_data)
            assert response.status_code == 200, f"Failed to create {section_type}: {response.text}"
            created_ids.append(response.json()["section_id"])
            print(f"✓ Created {section_type} section")
        
        # Cleanup
        for section_id in created_ids:
            requests.delete(f"{BASE_URL}/api/admin/homepage/section/{section_id}", headers=self.headers)
        print(f"✓ Cleaned up {len(created_ids)} test sections")
    
    def test_device_specific_settings(self):
        """Test that device-specific settings are stored correctly"""
        section_data = {
            "type": "hero_banner",
            "name": f"TEST_Device_{uuid.uuid4().hex[:8]}",
            "is_active": True,
            "container": {
                "desktop": {"height": "80vh", "minHeight": "500px"},
                "tablet": {"height": "60vh", "minHeight": "400px"},
                "mobile": {"height": "50vh", "minHeight": "300px"}
            },
            "text": {
                "heading": {
                    "content": "Device Test",
                    "desktop": {"fontSize": "72px", "posX": 50, "posY": 40},
                    "tablet": {"fontSize": "48px", "posX": 50, "posY": 45},
                    "mobile": {"fontSize": "32px", "posX": 50, "posY": 50}
                }
            }
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/homepage/section", headers=self.headers, json=section_data)
        assert response.status_code == 200
        section_id = response.json()["section_id"]
        
        # Verify device settings
        get_response = requests.get(f"{BASE_URL}/api/admin/homepage/sections", headers=self.headers)
        sections = get_response.json()
        created_section = next((s for s in sections if s.get("id") == section_id), None)
        
        assert created_section is not None
        assert created_section["container"]["desktop"]["height"] == "80vh"
        assert created_section["container"]["tablet"]["height"] == "60vh"
        assert created_section["container"]["mobile"]["height"] == "50vh"
        assert created_section["text"]["heading"]["desktop"]["fontSize"] == "72px"
        assert created_section["text"]["heading"]["tablet"]["fontSize"] == "48px"
        assert created_section["text"]["heading"]["mobile"]["fontSize"] == "32px"
        print(f"✓ Device-specific settings stored correctly")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/homepage/section/{section_id}", headers=self.headers)
    
    def test_public_endpoint_only_returns_active(self):
        """Test that public endpoint only returns active sections"""
        # Create an inactive section
        inactive_data = {
            "type": "banner",
            "name": f"TEST_Inactive_{uuid.uuid4().hex[:8]}",
            "is_active": False
        }
        response = requests.post(f"{BASE_URL}/api/admin/homepage/section", headers=self.headers, json=inactive_data)
        section_id = response.json()["section_id"]
        
        # Check public endpoint
        public_response = requests.get(f"{BASE_URL}/api/homepage/sections")
        public_sections = public_response.json()
        
        # Inactive section should not appear in public endpoint
        inactive_in_public = next((s for s in public_sections if s.get("id") == section_id), None)
        assert inactive_in_public is None, "Inactive section should not appear in public endpoint"
        print(f"✓ Public endpoint correctly excludes inactive sections")
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/admin/homepage/section/{section_id}", headers=self.headers)


class TestHomepageManagerAuth:
    """Test authentication for Homepage Manager APIs"""
    
    def test_admin_endpoints_require_auth(self):
        """Test that admin endpoints require authentication"""
        # Try without token
        response = requests.get(f"{BASE_URL}/api/admin/homepage/sections")
        assert response.status_code in [401, 403], "Admin endpoint should require auth"
        print(f"✓ Admin GET endpoint requires auth")
        
        response = requests.post(f"{BASE_URL}/api/admin/homepage/section", json={"type": "banner", "name": "test"})
        assert response.status_code in [401, 403], "Admin POST endpoint should require auth"
        print(f"✓ Admin POST endpoint requires auth")
    
    def test_public_endpoint_no_auth(self):
        """Test that public endpoint works without authentication"""
        response = requests.get(f"{BASE_URL}/api/homepage/sections")
        assert response.status_code == 200, "Public endpoint should work without auth"
        print(f"✓ Public endpoint works without auth")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
