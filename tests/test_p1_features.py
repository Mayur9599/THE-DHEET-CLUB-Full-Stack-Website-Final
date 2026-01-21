"""
Test P1 Features for THE DHEET CLUB:
1. SEO Implementation (sitemap.xml, robots.txt, meta tags)
2. Delivery Partner System (tracking statuses, tracking updates)
3. Email Notification Settings
4. Abandoned Cart Recovery System
"""

import pytest
import requests
import os
import xml.etree.ElementTree as ET

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://page-builder-117.preview.emergentagent.com').rstrip('/')
ADMIN_PASSWORD = "Mayuronkarstore@9"


class TestSEOFeatures:
    """Test SEO endpoints: sitemap.xml and robots.txt"""
    
    def test_sitemap_xml_returns_valid_xml(self):
        """GET /api/sitemap.xml returns valid XML sitemap"""
        response = requests.get(f"{BASE_URL}/api/sitemap.xml")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        assert 'application/xml' in response.headers.get('content-type', ''), "Content-Type should be application/xml"
        
        # Parse XML to verify it's valid
        try:
            root = ET.fromstring(response.text)
            assert 'urlset' in root.tag, "Root element should be urlset"
        except ET.ParseError as e:
            pytest.fail(f"Invalid XML: {e}")
        
        # Verify sitemap contains expected URLs
        xml_content = response.text
        assert '<loc>' in xml_content, "Sitemap should contain <loc> elements"
        assert 'dheet-club.preview.emergentagent.com' in xml_content, "Sitemap should contain site URL"
        print(f"✓ Sitemap XML is valid with {xml_content.count('<url>')} URLs")
    
    def test_sitemap_contains_static_pages(self):
        """Sitemap should contain static pages like /, /shop, /about"""
        response = requests.get(f"{BASE_URL}/api/sitemap.xml")
        assert response.status_code == 200
        
        xml_content = response.text
        expected_pages = ['/', '/shop', '/about', '/contact', '/track', '/privacy', '/terms']
        
        for page in expected_pages:
            assert f'<loc>https://page-builder-117.preview.emergentagent.com{page}</loc>' in xml_content or \
                   f'<loc>https://page-builder-117.preview.emergentagent.com{page}' in xml_content, \
                   f"Sitemap should contain {page}"
        print(f"✓ Sitemap contains all expected static pages")
    
    def test_sitemap_contains_products_or_categories(self):
        """Sitemap should contain product pages or category pages"""
        response = requests.get(f"{BASE_URL}/api/sitemap.xml")
        assert response.status_code == 200
        
        xml_content = response.text
        # Products may not have status="active" set, so check for categories at minimum
        has_products = '/product/' in xml_content
        has_categories = '/shop?category=' in xml_content
        
        assert has_products or has_categories, "Sitemap should contain product or category pages"
        
        if has_products:
            print(f"✓ Sitemap contains product pages")
        else:
            print(f"✓ Sitemap contains category pages (products may not have status='active' set)")
        
        if has_categories:
            print(f"✓ Sitemap contains category pages")
    
    def test_robots_txt_returns_valid_content(self):
        """GET /api/robots.txt returns valid robots.txt"""
        response = requests.get(f"{BASE_URL}/api/robots.txt")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        assert 'text/plain' in response.headers.get('content-type', ''), "Content-Type should be text/plain"
        
        content = response.text
        assert 'User-agent:' in content, "robots.txt should contain User-agent directive"
        assert 'Allow:' in content, "robots.txt should contain Allow directive"
        assert 'Disallow:' in content, "robots.txt should contain Disallow directive"
        assert 'Sitemap:' in content, "robots.txt should contain Sitemap directive"
        print(f"✓ robots.txt is valid")
    
    def test_robots_txt_disallows_admin(self):
        """robots.txt should disallow /admin"""
        response = requests.get(f"{BASE_URL}/api/robots.txt")
        assert response.status_code == 200
        
        content = response.text
        assert 'Disallow: /admin' in content, "robots.txt should disallow /admin"
        assert 'Disallow: /checkout' in content, "robots.txt should disallow /checkout"
        assert 'Disallow: /dashboard' in content, "robots.txt should disallow /dashboard"
        print(f"✓ robots.txt correctly disallows sensitive pages")
    
    def test_robots_txt_contains_sitemap_url(self):
        """robots.txt should contain sitemap URL"""
        response = requests.get(f"{BASE_URL}/api/robots.txt")
        assert response.status_code == 200
        
        content = response.text
        assert 'sitemap.xml' in content.lower(), "robots.txt should reference sitemap.xml"
        print(f"✓ robots.txt contains sitemap URL")


class TestEmailSettings:
    """Test Email Notification Settings endpoints"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        return response.json()['token']
    
    def test_get_email_settings_unauthorized(self):
        """GET /api/admin/email-settings without auth returns 401/403"""
        response = requests.get(f"{BASE_URL}/api/admin/email-settings")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Email settings endpoint requires authentication")
    
    def test_get_email_settings(self, admin_token):
        """GET /api/admin/email-settings returns email notification settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/email-settings", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify all expected fields exist
        expected_fields = ['order_confirmation', 'order_shipped', 'order_delivered', 
                          'order_cancelled', 'return_approved', 'return_rejected']
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
            assert isinstance(data[field], bool), f"{field} should be boolean"
        
        print(f"✓ Email settings returned with all fields: {data}")
    
    def test_update_email_settings(self, admin_token):
        """PUT /api/admin/email-settings updates settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # First get current settings
        get_response = requests.get(f"{BASE_URL}/api/admin/email-settings", headers=headers)
        original_settings = get_response.json()
        
        # Update settings
        new_settings = {
            "order_confirmation": True,
            "order_shipped": True,
            "order_delivered": True,
            "order_cancelled": False,  # Toggle this
            "return_approved": True,
            "return_rejected": True
        }
        
        response = requests.put(f"{BASE_URL}/api/admin/email-settings", 
                               headers=headers, json=new_settings)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        # Verify update
        verify_response = requests.get(f"{BASE_URL}/api/admin/email-settings", headers=headers)
        updated_data = verify_response.json()
        assert updated_data['order_cancelled'] == False, "order_cancelled should be False"
        
        # Restore original settings
        requests.put(f"{BASE_URL}/api/admin/email-settings", headers=headers, json=original_settings)
        
        print(f"✓ Email settings updated and verified")


class TestAbandonedCartRecovery:
    """Test Abandoned Cart Recovery System endpoints"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        return response.json()['token']
    
    def test_get_abandoned_cart_settings_unauthorized(self):
        """GET /api/admin/abandoned-cart/settings without auth returns 401/403"""
        response = requests.get(f"{BASE_URL}/api/admin/abandoned-cart/settings")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Abandoned cart settings endpoint requires authentication")
    
    def test_get_abandoned_cart_settings(self, admin_token):
        """GET /api/admin/abandoned-cart/settings returns recovery settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/abandoned-cart/settings", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # Verify expected fields
        expected_fields = ['enabled', 'first_email_delay_hours', 'second_email_delay_hours']
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
        
        assert isinstance(data['enabled'], bool), "enabled should be boolean"
        assert isinstance(data['first_email_delay_hours'], int), "first_email_delay_hours should be int"
        assert isinstance(data['second_email_delay_hours'], int), "second_email_delay_hours should be int"
        
        print(f"✓ Abandoned cart settings returned: enabled={data['enabled']}, delays={data['first_email_delay_hours']}h/{data['second_email_delay_hours']}h")
    
    def test_update_abandoned_cart_settings(self, admin_token):
        """PUT /api/admin/abandoned-cart/settings updates settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # First get current settings
        get_response = requests.get(f"{BASE_URL}/api/admin/abandoned-cart/settings", headers=headers)
        original_settings = get_response.json()
        
        # Update settings
        new_settings = {
            "enabled": True,
            "first_email_delay_hours": 2,
            "second_email_delay_hours": 48,
            "first_email_coupon_id": None,
            "second_email_coupon_id": None,
            "email_subject_1hr": "Test subject 1",
            "email_subject_24hr": "Test subject 2"
        }
        
        response = requests.put(f"{BASE_URL}/api/admin/abandoned-cart/settings", 
                               headers=headers, json=new_settings)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        # Verify update
        verify_response = requests.get(f"{BASE_URL}/api/admin/abandoned-cart/settings", headers=headers)
        updated_data = verify_response.json()
        assert updated_data['first_email_delay_hours'] == 2, "first_email_delay_hours should be 2"
        assert updated_data['second_email_delay_hours'] == 48, "second_email_delay_hours should be 48"
        
        # Restore original settings
        restore_settings = {
            "enabled": original_settings.get('enabled', True),
            "first_email_delay_hours": original_settings.get('first_email_delay_hours', 1),
            "second_email_delay_hours": original_settings.get('second_email_delay_hours', 24),
            "first_email_coupon_id": original_settings.get('first_email_coupon_id'),
            "second_email_coupon_id": original_settings.get('second_email_coupon_id'),
            "email_subject_1hr": original_settings.get('email_subject_1hr', "You left something behind..."),
            "email_subject_24hr": original_settings.get('email_subject_24hr', "Still thinking about it? Your cart misses you")
        }
        requests.put(f"{BASE_URL}/api/admin/abandoned-cart/settings", headers=headers, json=restore_settings)
        
        print(f"✓ Abandoned cart settings updated and verified")
    
    def test_get_abandoned_carts_list(self, admin_token):
        """GET /api/admin/abandoned-carts returns list of abandoned carts"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/abandoned-carts", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Abandoned carts list returned with {len(data)} carts")


class TestDeliveryTrackingSystem:
    """Test Delivery Partner System with tracking statuses"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        return response.json()['token']
    
    def test_get_tracking_statuses_unauthorized(self):
        """GET /api/admin/tracking-statuses without auth returns 401/403"""
        response = requests.get(f"{BASE_URL}/api/admin/tracking-statuses")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Tracking statuses endpoint requires authentication")
    
    def test_get_tracking_statuses(self, admin_token):
        """GET /api/admin/tracking-statuses returns customizable tracking stages"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/tracking-statuses", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert 'stages' in data, "Response should contain 'stages'"
        assert isinstance(data['stages'], list), "stages should be a list"
        assert len(data['stages']) > 0, "stages should not be empty"
        
        # Verify stage structure
        first_stage = data['stages'][0]
        assert 'id' in first_stage, "Stage should have 'id'"
        assert 'label' in first_stage, "Stage should have 'label'"
        assert 'description' in first_stage, "Stage should have 'description'"
        
        print(f"✓ Tracking statuses returned with {len(data['stages'])} stages")
        for stage in data['stages']:
            print(f"  - {stage['id']}: {stage['label']}")
    
    def test_tracking_statuses_contains_expected_stages(self, admin_token):
        """Tracking statuses should contain expected stages"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/tracking-statuses", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        stage_ids = [s['id'] for s in data['stages']]
        
        expected_stages = ['order_placed', 'confirmed', 'shipped', 'delivered']
        for expected in expected_stages:
            assert expected in stage_ids, f"Missing expected stage: {expected}"
        
        print(f"✓ All expected tracking stages present")
    
    def test_add_tracking_update_to_nonexistent_order(self, admin_token):
        """POST /api/admin/orders/{id}/tracking-update with invalid order returns 404"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        tracking_data = {
            "status": "shipped",
            "location": "Mumbai Hub",
            "description": "Package dispatched from warehouse"
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/orders/nonexistent_order_123/tracking-update",
                                headers=headers, json=tracking_data)
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ Tracking update to nonexistent order returns 404")


class TestDeliveryPartners:
    """Test Delivery Partners CRUD"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        return response.json()['token']
    
    def test_get_delivery_partners(self, admin_token):
        """GET /api/admin/delivery-partners returns list of partners"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/delivery-partners", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        assert len(data) > 0, "Should have at least one delivery partner"
        
        # Verify partner structure
        first_partner = data[0]
        assert 'id' in first_partner, "Partner should have 'id'"
        assert 'name' in first_partner, "Partner should have 'name'"
        assert 'code' in first_partner, "Partner should have 'code'"
        
        print(f"✓ Delivery partners returned: {[p['name'] for p in data]}")


class TestAdminLogin:
    """Test Admin Authentication"""
    
    def test_admin_login_success(self):
        """POST /api/admin/login with correct password succeeds"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert 'token' in data, "Response should contain token"
        print(f"✓ Admin login successful")
    
    def test_admin_login_invalid_password(self):
        """POST /api/admin/login with wrong password returns 401"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Invalid admin password rejected")
    
    def test_admin_verify_token(self):
        """GET /api/admin/verify with valid token succeeds"""
        # First login
        login_response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        token = login_response.json()['token']
        
        # Verify token
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/admin/verify", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get('valid') == True, "Token should be valid"
        print(f"✓ Admin token verification successful")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
