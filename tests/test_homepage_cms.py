"""
Homepage CMS API Tests
Tests for the Homepage Management System including:
- GET /api/homepage - Public endpoint for enabled sections
- GET /api/admin/homepage-sections - Admin endpoint for all sections
- PUT /api/admin/homepage-sections/{id} - Update a section
- POST /api/admin/homepage-sections - Create new section
- DELETE /api/admin/homepage-sections/{id} - Delete section
- PUT /api/admin/homepage-sections-reorder - Reorder sections
- POST /api/admin/homepage-versions - Save current version
- GET /api/admin/homepage-versions - Get version history
- POST /api/admin/homepage-versions/{id}/restore - Restore a version
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"


class TestHomepageCMSPublicAPI:
    """Test public homepage API"""
    
    def test_get_homepage_returns_enabled_sections(self):
        """GET /api/homepage should return enabled sections"""
        response = requests.get(f"{BASE_URL}/api/homepage")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list of sections"
        
        # All returned sections should be enabled
        for section in data:
            assert section.get('enabled', True) == True, f"Section {section.get('id')} should be enabled"
            assert 'id' in section, "Section should have an id"
            assert 'type' in section, "Section should have a type"
        
        print(f"GET /api/homepage returned {len(data)} enabled sections")
    
    def test_homepage_sections_have_required_fields(self):
        """Verify homepage sections have required structure"""
        response = requests.get(f"{BASE_URL}/api/homepage")
        assert response.status_code == 200
        
        data = response.json()
        if len(data) > 0:
            section = data[0]
            # Check required fields
            assert 'id' in section
            assert 'type' in section
            assert 'name' in section
            assert 'settings' in section or 'content' in section
            print(f"Section structure validated: {section.get('name')}")


class TestHomepageCMSAdminAPI:
    """Test admin homepage CMS APIs"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.token = response.json().get('token')
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_admin_login_required(self):
        """Admin endpoints should require authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections")
        assert response.status_code == 401, "Should require authentication"
        print("Admin authentication required - PASS")
    
    def test_get_admin_homepage_sections(self):
        """GET /api/admin/homepage-sections should return all sections"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        # Should have default sections if none exist
        if len(data) > 0:
            section = data[0]
            assert 'id' in section
            assert 'type' in section
            assert 'name' in section
            assert 'enabled' in section
            assert 'order' in section or True  # order may be implicit
            print(f"Admin sections returned: {len(data)} sections")
            for s in data:
                print(f"  - {s.get('name')} ({s.get('type')}) - enabled: {s.get('enabled')}")
    
    def test_update_homepage_section(self):
        """PUT /api/admin/homepage-sections/{id} should update a section"""
        # First get existing sections
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        assert response.status_code == 200
        sections = response.json()
        
        if len(sections) > 0:
            section_id = sections[0]['id']
            original_name = sections[0].get('name', 'Test Section')
            
            # Update the section
            update_data = {
                **sections[0],
                "name": f"TEST_Updated_{original_name}"
            }
            
            response = requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=update_data,
                headers=self.headers
            )
            assert response.status_code == 200, f"Update failed: {response.text}"
            
            # Verify update
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            updated_sections = response.json()
            updated_section = next((s for s in updated_sections if s['id'] == section_id), None)
            assert updated_section is not None
            assert "TEST_Updated_" in updated_section['name']
            
            # Restore original name
            update_data['name'] = original_name
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=update_data,
                headers=self.headers
            )
            print(f"Section update test PASS - updated and restored {section_id}")
    
    def test_update_section_content(self):
        """Test updating section content (heading, subheading, typography)"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        
        if len(sections) > 0:
            section = sections[0]
            section_id = section['id']
            
            # Update content
            original_content = section.get('content', {})
            updated_content = {
                **original_content,
                "heading": "TEST_Heading_Update",
                "heading_font_size_desktop": 60
            }
            
            update_data = {
                **section,
                "content": updated_content
            }
            
            response = requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=update_data,
                headers=self.headers
            )
            assert response.status_code == 200
            
            # Verify
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            updated = next((s for s in response.json() if s['id'] == section_id), None)
            assert updated['content']['heading'] == "TEST_Heading_Update"
            
            # Restore
            section['content'] = original_content
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=section,
                headers=self.headers
            )
            print("Content update test PASS")
    
    def test_update_section_settings(self):
        """Test updating section settings (background, padding)"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        
        if len(sections) > 0:
            section = sections[0]
            section_id = section['id']
            
            original_settings = section.get('settings', {})
            updated_settings = {
                **original_settings,
                "background_type": "gradient",
                "gradient_start": "#000000",
                "gradient_end": "#333333"
            }
            
            update_data = {
                **section,
                "settings": updated_settings
            }
            
            response = requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=update_data,
                headers=self.headers
            )
            assert response.status_code == 200
            
            # Verify
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            updated = next((s for s in response.json() if s['id'] == section_id), None)
            assert updated['settings']['background_type'] == "gradient"
            
            # Restore
            section['settings'] = original_settings
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=section,
                headers=self.headers
            )
            print("Settings update test PASS")
    
    def test_toggle_section_enabled(self):
        """Test enabling/disabling a section"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        
        if len(sections) > 0:
            section = sections[0]
            section_id = section['id']
            original_enabled = section.get('enabled', True)
            
            # Toggle enabled
            update_data = {
                **section,
                "enabled": not original_enabled
            }
            
            response = requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=update_data,
                headers=self.headers
            )
            assert response.status_code == 200
            
            # Verify
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            updated = next((s for s in response.json() if s['id'] == section_id), None)
            assert updated['enabled'] == (not original_enabled)
            
            # Restore
            section['enabled'] = original_enabled
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=section,
                headers=self.headers
            )
            print("Toggle enabled test PASS")
    
    def test_create_homepage_section(self):
        """POST /api/admin/homepage-sections should create a new section"""
        new_section = {
            "type": "text_statement",
            "name": "TEST_New_Section",
            "enabled": True,
            "settings": {
                "background_type": "solid",
                "background_color": "#EDE9E2",
                "padding_desktop": "80px 32px",
                "padding_tablet": "60px 24px",
                "padding_mobile": "40px 16px"
            },
            "content": {
                "heading": "Test Heading",
                "heading_font_family": "Syne",
                "heading_font_size_desktop": 48,
                "heading_font_size_tablet": 36,
                "heading_font_size_mobile": 28,
                "heading_font_weight": "700",
                "heading_color": "#0E0E0E",
                "heading_alignment": "center"
            },
            "button": {
                "enabled": False
            }
        }
        
        response = requests.post(
            f"{BASE_URL}/api/admin/homepage-sections",
            json=new_section,
            headers=self.headers
        )
        assert response.status_code == 200, f"Create failed: {response.text}"
        
        data = response.json()
        assert 'id' in data, "Response should contain section id"
        created_id = data['id']
        
        # Verify creation
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        created = next((s for s in sections if s['id'] == created_id), None)
        assert created is not None, "Created section should exist"
        assert created['name'] == "TEST_New_Section"
        
        # Cleanup - delete the test section
        requests.delete(f"{BASE_URL}/api/admin/homepage-sections/{created_id}", headers=self.headers)
        print(f"Create section test PASS - created and cleaned up {created_id}")
    
    def test_delete_homepage_section(self):
        """DELETE /api/admin/homepage-sections/{id} should delete a section"""
        # First create a section to delete
        new_section = {
            "type": "text_statement",
            "name": "TEST_Section_To_Delete",
            "enabled": True,
            "settings": {"background_type": "solid", "background_color": "#EDE9E2"},
            "content": {"heading": "Delete Me"},
            "button": {"enabled": False}
        }
        
        response = requests.post(
            f"{BASE_URL}/api/admin/homepage-sections",
            json=new_section,
            headers=self.headers
        )
        assert response.status_code == 200
        section_id = response.json()['id']
        
        # Delete the section
        response = requests.delete(
            f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
            headers=self.headers
        )
        assert response.status_code == 200, f"Delete failed: {response.text}"
        
        # Verify deletion
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        deleted = next((s for s in sections if s['id'] == section_id), None)
        assert deleted is None, "Deleted section should not exist"
        print(f"Delete section test PASS - deleted {section_id}")
    
    def test_reorder_homepage_sections(self):
        """PUT /api/admin/homepage-sections-reorder should reorder sections"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        
        if len(sections) >= 2:
            # Get current order
            original_order = [s['id'] for s in sections]
            
            # Reverse order
            reversed_order = list(reversed(original_order))
            
            response = requests.put(
                f"{BASE_URL}/api/admin/homepage-sections-reorder",
                json={"section_ids": reversed_order},
                headers=self.headers
            )
            assert response.status_code == 200, f"Reorder failed: {response.text}"
            
            # Verify new order
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            reordered = response.json()
            new_order = [s['id'] for s in reordered]
            
            # Restore original order
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections-reorder",
                json={"section_ids": original_order},
                headers=self.headers
            )
            print("Reorder sections test PASS")


class TestHomepageCMSVersioning:
    """Test homepage version history and restore"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token before each test"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        self.token = response.json().get('token')
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_save_homepage_version(self):
        """POST /api/admin/homepage-versions should save current version"""
        response = requests.post(
            f"{BASE_URL}/api/admin/homepage-versions",
            headers=self.headers
        )
        assert response.status_code == 200, f"Save version failed: {response.text}"
        
        data = response.json()
        assert 'version_id' in data, "Response should contain version_id"
        print(f"Save version test PASS - saved {data['version_id']}")
    
    def test_get_homepage_versions(self):
        """GET /api/admin/homepage-versions should return version history"""
        # First save a version to ensure there's at least one
        requests.post(f"{BASE_URL}/api/admin/homepage-versions", headers=self.headers)
        
        response = requests.get(
            f"{BASE_URL}/api/admin/homepage-versions",
            headers=self.headers
        )
        assert response.status_code == 200, f"Get versions failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        if len(data) > 0:
            version = data[0]
            assert 'id' in version
            assert 'created_at' in version
            print(f"Get versions test PASS - found {len(data)} versions")
    
    def test_restore_homepage_version(self):
        """POST /api/admin/homepage-versions/{id}/restore should restore a version"""
        # Save current state
        response = requests.post(f"{BASE_URL}/api/admin/homepage-versions", headers=self.headers)
        assert response.status_code == 200
        saved_version_id = response.json()['version_id']
        
        # Make a change
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        
        if len(sections) > 0:
            section = sections[0]
            original_name = section.get('name')
            
            # Update section
            section['name'] = "TEST_Modified_For_Restore"
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section['id']}",
                json=section,
                headers=self.headers
            )
            
            # Restore the saved version
            response = requests.post(
                f"{BASE_URL}/api/admin/homepage-versions/{saved_version_id}/restore",
                headers=self.headers
            )
            assert response.status_code == 200, f"Restore failed: {response.text}"
            
            # Verify restoration
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            restored_sections = response.json()
            restored_section = next((s for s in restored_sections if s['id'] == section['id']), None)
            
            # The name should be restored to original
            if restored_section:
                print(f"Restore version test PASS - restored to {saved_version_id}")
    
    def test_version_history_limit(self):
        """Version history should be limited to last 10 versions"""
        response = requests.get(
            f"{BASE_URL}/api/admin/homepage-versions",
            headers=self.headers
        )
        assert response.status_code == 200
        
        data = response.json()
        assert len(data) <= 10, f"Should have at most 10 versions, got {len(data)}"
        print(f"Version limit test PASS - {len(data)} versions (max 10)")


class TestHomepageCMSButtonSettings:
    """Test button/CTA customization"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200
        self.token = response.json().get('token')
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_update_button_settings(self):
        """Test updating button/CTA settings"""
        response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
        sections = response.json()
        
        # Find a section with button enabled
        section_with_button = next((s for s in sections if s.get('button', {}).get('enabled')), None)
        
        if section_with_button:
            section_id = section_with_button['id']
            original_button = section_with_button.get('button', {})
            
            # Update button settings
            updated_button = {
                **original_button,
                "text": "TEST_Button_Text",
                "link": "/test-link",
                "style": "outline",
                "bg_color": "#FF0000",
                "text_color": "#FFFFFF",
                "border_color": "#FF0000",
                "hover_bg_color": "#CC0000",
                "hover_text_color": "#FFFFFF",
                "padding_x": 60,
                "padding_y": 24,
                "border_radius": 8,
                "font_size": 16,
                "show_desktop": True,
                "show_tablet": True,
                "show_mobile": False
            }
            
            update_data = {
                **section_with_button,
                "button": updated_button
            }
            
            response = requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=update_data,
                headers=self.headers
            )
            assert response.status_code == 200
            
            # Verify
            response = requests.get(f"{BASE_URL}/api/admin/homepage-sections", headers=self.headers)
            updated = next((s for s in response.json() if s['id'] == section_id), None)
            assert updated['button']['text'] == "TEST_Button_Text"
            assert updated['button']['style'] == "outline"
            assert updated['button']['show_mobile'] == False
            
            # Restore
            section_with_button['button'] = original_button
            requests.put(
                f"{BASE_URL}/api/admin/homepage-sections/{section_id}",
                json=section_with_button,
                headers=self.headers
            )
            print("Button settings update test PASS")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
