"""
Test Announcement Bar API endpoints
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com').rstrip('/')

class TestAnnouncementBarAPI:
    """Test announcement bar API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        # Login as admin
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "Mayuronkarstore@9"})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        self.admin_token = response.json().get("token")
        self.headers = {"Authorization": f"Bearer {self.admin_token}"}
    
    def test_get_public_announcement(self):
        """Test GET /api/announcement - public endpoint"""
        response = requests.get(f"{BASE_URL}/api/announcement")
        assert response.status_code == 200, f"Failed to get announcement: {response.text}"
        
        data = response.json()
        # Verify response structure
        assert "enabled" in data, "Missing 'enabled' field"
        assert "messages" in data, "Missing 'messages' field"
        assert "background_color" in data, "Missing 'background_color' field"
        assert "text_color" in data, "Missing 'text_color' field"
        assert "auto_scroll" in data, "Missing 'auto_scroll' field"
        
        # Verify size settings
        assert "height" in data, "Missing 'height' field"
        assert "font_size_desktop" in data, "Missing 'font_size_desktop' field"
        assert "font_size_mobile" in data, "Missing 'font_size_mobile' field"
        
        print(f"✅ Public announcement API returns correct structure")
        print(f"   enabled: {data['enabled']}")
        print(f"   messages count: {len(data['messages'])}")
        print(f"   height: {data['height']}px")
        print(f"   font_size_desktop: {data['font_size_desktop']}px")
        print(f"   font_size_mobile: {data['font_size_mobile']}px")
    
    def test_get_admin_announcement_settings(self):
        """Test GET /api/admin/announcement-settings - requires auth"""
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings", headers=self.headers)
        assert response.status_code == 200, f"Failed to get admin announcement settings: {response.text}"
        
        data = response.json()
        assert "enabled" in data
        assert "messages" in data
        print(f"✅ Admin announcement settings API works")
    
    def test_admin_announcement_settings_requires_auth(self):
        """Test that admin endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✅ Admin endpoint correctly requires authentication")
    
    def test_update_announcement_settings(self):
        """Test PUT /api/admin/announcement-settings"""
        # First get current settings
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings", headers=self.headers)
        original_settings = response.json()
        
        # Update with new settings
        updated_settings = {
            "enabled": True,
            "messages": [
                {"id": "test_msg_1", "text": "TEST MESSAGE 1", "link": "/test", "is_active": True},
                {"id": "test_msg_2", "text": "TEST MESSAGE 2", "link": "/test2", "is_active": True}
            ],
            "background_color": "#1a1a1a",
            "text_color": "#ffffff",
            "auto_scroll": True,
            "scroll_speed": 6,
            "height": 50,
            "font_size_desktop": 16,
            "font_size_mobile": 13
        }
        
        response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", 
                               json=updated_settings, headers=self.headers)
        assert response.status_code == 200, f"Failed to update settings: {response.text}"
        print(f"✅ Announcement settings updated successfully")
        
        # Verify the update via public API
        response = requests.get(f"{BASE_URL}/api/announcement")
        data = response.json()
        
        assert data["height"] == 50, f"Height not updated: {data['height']}"
        assert data["font_size_desktop"] == 16, f"Font size desktop not updated: {data['font_size_desktop']}"
        assert data["font_size_mobile"] == 13, f"Font size mobile not updated: {data['font_size_mobile']}"
        assert len(data["messages"]) == 2, f"Messages not updated: {len(data['messages'])}"
        print(f"✅ Settings verified via public API")
        
        # Restore original settings
        response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", 
                               json=original_settings, headers=self.headers)
        assert response.status_code == 200
        print(f"✅ Original settings restored")
    
    def test_disable_announcement_bar(self):
        """Test disabling the announcement bar"""
        # Get current settings
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings", headers=self.headers)
        original_settings = response.json()
        
        # Disable the bar
        disabled_settings = {**original_settings, "enabled": False}
        response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", 
                               json=disabled_settings, headers=self.headers)
        assert response.status_code == 200
        
        # Verify via public API
        response = requests.get(f"{BASE_URL}/api/announcement")
        data = response.json()
        assert data["enabled"] == False, "Announcement bar should be disabled"
        print(f"✅ Announcement bar disabled successfully")
        
        # Re-enable
        response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", 
                               json=original_settings, headers=self.headers)
        assert response.status_code == 200
        print(f"✅ Announcement bar re-enabled")
    
    def test_message_active_toggle(self):
        """Test toggling individual message active status"""
        # Get current settings
        response = requests.get(f"{BASE_URL}/api/admin/announcement-settings", headers=self.headers)
        original_settings = response.json()
        
        # Modify first message to inactive
        if original_settings.get("messages") and len(original_settings["messages"]) > 0:
            modified_settings = {**original_settings}
            target_msg_id = modified_settings["messages"][0]["id"]
            modified_settings["messages"][0]["is_active"] = False
            
            response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", 
                                   json=modified_settings, headers=self.headers)
            assert response.status_code == 200
            
            # Verify - find the message by ID
            response = requests.get(f"{BASE_URL}/api/announcement")
            data = response.json()
            target_msg = next((m for m in data["messages"] if m["id"] == target_msg_id), None)
            if target_msg:
                assert target_msg["is_active"] == False, f"Message {target_msg_id} should be inactive"
            print(f"✅ Message active toggle works")
            
            # Restore
            response = requests.put(f"{BASE_URL}/api/admin/announcement-settings", 
                                   json=original_settings, headers=self.headers)
            assert response.status_code == 200
            print(f"✅ Original message status restored")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
