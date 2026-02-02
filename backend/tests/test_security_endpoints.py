"""
Security Endpoints Tests for THE DHEET CLUB Admin Panel
Tests: 2FA setup/management, blocked IPs, security status
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestSecurityStatus:
    """Test public security status endpoint"""
    
    def test_security_status_returns_all_features(self):
        """Test /api/security/status returns all security features"""
        response = requests.get(f"{BASE_URL}/api/security/status")
        assert response.status_code == 200
        
        data = response.json()
        # Verify all expected security features are present
        expected_features = [
            "ssl_enforced",
            "rate_limiting", 
            "xss_protection",
            "csrf_protection",
            "security_headers",
            "input_sanitization",
            "login_lockout",
            "2fa_available"
        ]
        
        for feature in expected_features:
            assert feature in data, f"Missing security feature: {feature}"
            assert isinstance(data[feature], bool), f"Feature {feature} should be boolean"
        
        print(f"Security status response: {data}")


class TestAdminLogin:
    """Test admin login for security testing"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Admin login failed - skipping authenticated tests")
    
    def test_admin_login_success(self):
        """Test admin login with correct password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        assert response.status_code == 200
        
        data = response.json()
        assert "token" in data
        assert data.get("message") == "Admin login successful"
        print(f"Admin login successful, role: {data.get('role')}")
    
    def test_admin_login_invalid_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "wrongpassword123"
        })
        assert response.status_code == 401
        print("Invalid password correctly rejected")


class Test2FAEndpoints:
    """Test 2FA setup, verify, disable, and status endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Admin login failed - skipping authenticated tests")
    
    def test_2fa_status_endpoint(self, admin_token):
        """Test /api/admin/2fa/status returns current 2FA status"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/2fa/status", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "enabled" in data
        assert isinstance(data["enabled"], bool)
        print(f"2FA status: enabled={data['enabled']}")
    
    def test_2fa_setup_endpoint(self, admin_token):
        """Test /api/admin/2fa/setup initiates 2FA setup"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.post(f"{BASE_URL}/api/admin/2fa/setup", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify setup response contains required fields
        assert "secret" in data, "Missing 2FA secret"
        assert "provisioning_uri" in data, "Missing provisioning URI"
        assert "message" in data
        
        # Verify secret format (base32)
        assert len(data["secret"]) >= 16, "Secret should be at least 16 characters"
        
        # Verify provisioning URI format
        assert "otpauth://totp/" in data["provisioning_uri"]
        assert "The%20Dheet%20Club" in data["provisioning_uri"] or "The Dheet Club" in data["provisioning_uri"]
        
        print(f"2FA setup initiated, secret length: {len(data['secret'])}")
    
    def test_2fa_verify_without_setup(self, admin_token):
        """Test 2FA verify fails without prior setup"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        # First clear any pending setup
        response = requests.post(f"{BASE_URL}/api/admin/2fa/verify", 
                                headers=headers,
                                json={"token": "123456"})
        # Should fail with 400 if no setup in progress or invalid token
        assert response.status_code in [400, 401]
        print("2FA verify correctly requires valid setup")
    
    def test_2fa_disable_without_enabled(self, admin_token):
        """Test 2FA disable fails when not enabled"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # First check if 2FA is enabled
        status_response = requests.get(f"{BASE_URL}/api/admin/2fa/status", headers=headers)
        if status_response.json().get("enabled"):
            pytest.skip("2FA is enabled - cannot test disable without enabled")
        
        response = requests.post(f"{BASE_URL}/api/admin/2fa/disable",
                                headers=headers,
                                json={"token": "123456"})
        assert response.status_code == 400
        print("2FA disable correctly fails when not enabled")


class TestBlockedIPsEndpoints:
    """Test blocked IPs management endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Admin login failed - skipping authenticated tests")
    
    def test_get_blocked_ips(self, admin_token):
        """Test /api/admin/security/blocked-ips returns list"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/security/blocked-ips", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Blocked IPs count: {len(data)}")
        
        # If there are blocked IPs, verify structure
        if len(data) > 0:
            ip_entry = data[0]
            assert "ip" in ip_entry
            print(f"Sample blocked IP: {ip_entry}")
    
    def test_unblock_ip_endpoint(self, admin_token):
        """Test /api/admin/security/unblock-ip endpoint"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Test with a non-existent IP (should still return success)
        response = requests.post(f"{BASE_URL}/api/admin/security/unblock-ip",
                                headers=headers,
                                json={"ip": "192.168.1.999"})
        
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"Unblock IP response: {data}")


class TestActivityLogs:
    """Test activity logs endpoint"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Admin login failed - skipping authenticated tests")
    
    def test_get_activity_logs(self, admin_token):
        """Test /api/admin/activity-logs returns logs"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/activity-logs?limit=50", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Activity logs count: {len(data)}")
        
        # If there are logs, verify structure
        if len(data) > 0:
            log_entry = data[0]
            assert "action" in log_entry or "user" in log_entry
            print(f"Sample log entry: {log_entry.get('action', 'N/A')}")


class TestAdminPasswordManagement:
    """Test admin password management endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Admin login failed - skipping authenticated tests")
    
    def test_get_current_password(self, admin_token):
        """Test /api/admin/current-password returns password"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/current-password", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "current_password" in data
        print(f"Current password retrieved successfully")
    
    def test_change_password_wrong_current(self, admin_token):
        """Test password change fails with wrong current password"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.put(f"{BASE_URL}/api/admin/change-password",
                               headers=headers,
                               json={
                                   "current_password": "wrongpassword",
                                   "new_password": "newpassword123"
                               })
        
        assert response.status_code == 401
        print("Password change correctly rejected with wrong current password")


class TestAdminUsersManagement:
    """Test admin users CRUD endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "Mayuronkarstore@9"
        })
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Admin login failed - skipping authenticated tests")
    
    def test_get_admin_users(self, admin_token):
        """Test /api/admin/users returns user list"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/users", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Admin users count: {len(data)}")
    
    def test_get_admin_roles(self, admin_token):
        """Test /api/admin/roles returns available roles"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/roles", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, dict)
        
        # Verify expected roles exist
        expected_roles = ["super_admin", "order_manager", "product_manager", "content_manager"]
        for role in expected_roles:
            assert role in data, f"Missing role: {role}"
        
        print(f"Available roles: {list(data.keys())}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
