"""
Test Suite for QR Campaigns and GST Accounting Features
- QR Campaigns: Create, List, View, Download CSV, QR Image, Scan, Redeem
- GST Accounting: Purchase Invoices, Credit Notes, GSTR Reports, Bank Reconciliation
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'Mayuronkarstore@9')

class TestAdminAuth:
    """Admin authentication tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin token for authenticated requests"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "token" in data, "No token in response"
        return data["token"]
    
    def test_admin_login(self):
        """Test admin login works"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data


class TestQRCampaigns:
    """QR Campaigns CRUD and functionality tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        """Auth headers"""
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_get_qr_campaigns_list(self, headers):
        """Test GET /api/admin/qr-campaigns - List all campaigns"""
        response = requests.get(f"{BASE_URL}/api/admin/qr-campaigns", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} QR campaigns")
    
    def test_create_qr_campaign(self, headers):
        """Test POST /api/admin/qr-campaigns - Create new campaign"""
        campaign_data = {
            "name": f"TEST_Campaign_{uuid.uuid4().hex[:6]}",
            "description": "Test QR campaign for automated testing",
            "discount_type": "percentage",
            "discount_value": 15,
            "max_discount_cap": 500,
            "min_cart_value": 1000,
            "num_codes": 5,
            "code_prefix": "TEST",
            "single_use": True,
            "lock_to_first_scanner": True,
            "one_per_customer": True,
            "require_registration": True,
            "is_active": True
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/qr-campaigns", json=campaign_data, headers=headers)
        assert response.status_code == 200, f"Failed to create campaign: {response.text}"
        data = response.json()
        
        assert "campaign" in data
        assert "codes_generated" in data
        assert data["codes_generated"] == 5
        assert data["campaign"]["name"] == campaign_data["name"]
        assert data["campaign"]["discount_type"] == "percentage"
        assert data["campaign"]["discount_value"] == 15
        
        # Store campaign ID for later tests
        TestQRCampaigns.test_campaign_id = data["campaign"]["id"]
        print(f"Created campaign: {data['campaign']['id']} with {data['codes_generated']} codes")
    
    def test_get_campaign_details(self, headers):
        """Test GET /api/admin/qr-campaigns/{id} - Get campaign with codes"""
        campaign_id = getattr(TestQRCampaigns, 'test_campaign_id', None)
        if not campaign_id:
            pytest.skip("No test campaign created")
        
        response = requests.get(f"{BASE_URL}/api/admin/qr-campaigns/{campaign_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "codes" in data
        assert len(data["codes"]) == 5
        assert data["total_codes"] == 5
        
        # Store a code for scan/redeem tests
        TestQRCampaigns.test_code = data["codes"][0]["code"]
        TestQRCampaigns.test_code_id = data["codes"][0]["id"]
        print(f"Campaign has {len(data['codes'])} codes. First code: {TestQRCampaigns.test_code}")
    
    def test_download_csv(self, headers):
        """Test GET /api/admin/qr-campaigns/{id}/download-all - Download CSV"""
        campaign_id = getattr(TestQRCampaigns, 'test_campaign_id', None)
        if not campaign_id:
            pytest.skip("No test campaign created")
        
        response = requests.get(f"{BASE_URL}/api/admin/qr-campaigns/{campaign_id}/download-all", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "csv" in data
        assert "Code,URL,Status,Locked To,Redeemed At" in data["csv"]
        assert data["total_codes"] == 5
        print(f"CSV download successful with {data['total_codes']} codes")
    
    def test_get_qr_image(self, headers):
        """Test GET /api/admin/qr-campaigns/{campaign_id}/qr-image/{code_id} - Get QR image"""
        campaign_id = getattr(TestQRCampaigns, 'test_campaign_id', None)
        code_id = getattr(TestQRCampaigns, 'test_code_id', None)
        if not campaign_id or not code_id:
            pytest.skip("No test campaign/code created")
        
        response = requests.get(f"{BASE_URL}/api/admin/qr-campaigns/{campaign_id}/qr-image/{code_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "qr_image" in data
        assert data["qr_image"].startswith("data:image/png;base64,")
        assert "url" in data
        print(f"QR image generated for code. URL: {data['url']}")


class TestQRCodePublicAPIs:
    """Public QR code scan and redeem APIs"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    @pytest.fixture(scope="class")
    def test_campaign_and_code(self, headers):
        """Create a fresh campaign for public API tests"""
        campaign_data = {
            "name": f"TEST_PublicAPI_{uuid.uuid4().hex[:6]}",
            "description": "Test campaign for public API testing",
            "discount_type": "flat",
            "discount_value": 100,
            "min_cart_value": 500,
            "num_codes": 3,
            "code_prefix": "PUB",
            "single_use": True,
            "lock_to_first_scanner": True,
            "is_active": True
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/qr-campaigns", json=campaign_data, headers=headers)
        assert response.status_code == 200
        campaign = response.json()["campaign"]
        
        # Get codes
        response = requests.get(f"{BASE_URL}/api/admin/qr-campaigns/{campaign['id']}", headers=headers)
        codes = response.json()["codes"]
        
        return {"campaign": campaign, "codes": codes}
    
    def test_scan_qr_code_valid(self, test_campaign_and_code):
        """Test POST /api/qr-code/scan - Scan valid code"""
        code = test_campaign_and_code["codes"][0]["code"]
        
        response = requests.post(f"{BASE_URL}/api/qr-code/scan", json={
            "code": code,
            "customer_id": "test_customer_123",
            "email": "test@example.com"
        })
        assert response.status_code == 200
        data = response.json()
        
        assert data["valid"] == True
        assert data["code"] == code
        assert data["discount_type"] == "flat"
        assert data["discount_value"] == 100
        print(f"Scan successful: {data['message']}")
    
    def test_scan_qr_code_invalid(self):
        """Test POST /api/qr-code/scan - Scan invalid code"""
        response = requests.post(f"{BASE_URL}/api/qr-code/scan", json={
            "code": "INVALID_CODE_12345"
        })
        assert response.status_code == 200
        data = response.json()
        
        assert data["valid"] == False
        assert "Invalid code" in data["message"]
    
    def test_scan_qr_code_missing(self):
        """Test POST /api/qr-code/scan - Missing code parameter"""
        response = requests.post(f"{BASE_URL}/api/qr-code/scan", json={})
        assert response.status_code == 400
    
    def test_redeem_qr_code(self, test_campaign_and_code):
        """Test POST /api/qr-code/redeem - Redeem code during checkout"""
        code = test_campaign_and_code["codes"][1]["code"]  # Use second code
        
        response = requests.post(f"{BASE_URL}/api/qr-code/redeem", json={
            "code": code,
            "customer_id": "test_customer_456",
            "order_id": "test_order_789",
            "cart_total": 1000
        })
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == True
        assert data["discount"] == 100  # Flat discount
        print(f"Redeem successful: {data['message']}")
    
    def test_redeem_qr_code_already_used(self, test_campaign_and_code):
        """Test POST /api/qr-code/redeem - Try to redeem already used code"""
        code = test_campaign_and_code["codes"][1]["code"]  # Same code as above
        
        response = requests.post(f"{BASE_URL}/api/qr-code/redeem", json={
            "code": code,
            "customer_id": "test_customer_999",
            "order_id": "test_order_999",
            "cart_total": 1000
        })
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == False
        assert "already been used" in data["message"]
    
    def test_redeem_qr_code_min_cart_not_met(self, test_campaign_and_code):
        """Test POST /api/qr-code/redeem - Cart total below minimum"""
        code = test_campaign_and_code["codes"][2]["code"]  # Use third code
        
        response = requests.post(f"{BASE_URL}/api/qr-code/redeem", json={
            "code": code,
            "customer_id": "test_customer_low",
            "order_id": "test_order_low",
            "cart_total": 200  # Below min_cart_value of 500
        })
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == False
        assert "Minimum cart value" in data["message"]


class TestPurchaseInvoices:
    """Purchase Invoices CRUD tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_get_purchase_invoices_list(self, headers):
        """Test GET /api/admin/purchase-invoices - List all purchase invoices"""
        response = requests.get(f"{BASE_URL}/api/admin/purchase-invoices", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} purchase invoices")
    
    def test_create_purchase_invoice(self, headers):
        """Test POST /api/admin/purchase-invoices - Create purchase invoice"""
        invoice_data = {
            "invoice_number": f"TEST_PINV_{uuid.uuid4().hex[:6]}",
            "invoice_date": datetime.now().strftime("%Y-%m-%d"),
            "supplier_name": "Test Supplier Pvt Ltd",
            "supplier_gstin": "27AABCT1234A1ZV",
            "supplier_state": "27",
            "items": [
                {
                    "description": "Test Raw Material",
                    "hsn_code": "5208",
                    "quantity": 100,
                    "rate": 50,
                    "gst_rate": 5
                }
            ],
            "taxable_amount": 5000,
            "total_cgst": 125,
            "total_sgst": 125,
            "total_igst": 0,
            "total_gst": 250,
            "total_amount": 5250
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/purchase-invoices", json=invoice_data, headers=headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        assert "id" in data
        assert data["message"] == "Purchase invoice created"
        TestPurchaseInvoices.test_invoice_id = data["id"]
        print(f"Created purchase invoice: {data['id']}")
    
    def test_verify_purchase_invoice_in_list(self, headers):
        """Verify created invoice appears in list"""
        response = requests.get(f"{BASE_URL}/api/admin/purchase-invoices", headers=headers)
        assert response.status_code == 200
        invoices = response.json()
        
        test_invoices = [inv for inv in invoices if inv.get("invoice_number", "").startswith("TEST_PINV_")]
        assert len(test_invoices) > 0, "Test invoice not found in list"
        print(f"Found {len(test_invoices)} test purchase invoices")


class TestCreditNotes:
    """Credit Notes tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_get_credit_notes_list(self, headers):
        """Test GET /api/admin/credit-notes - List all credit notes"""
        response = requests.get(f"{BASE_URL}/api/admin/credit-notes", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} credit notes")
    
    def test_create_credit_note(self, headers):
        """Test POST /api/admin/credit-notes - Create credit note"""
        note_data = {
            "original_invoice_number": "TEST_INV_001",
            "customer_name": "Test Customer",
            "customer_gstin": "27AABCT5678B1ZV",
            "reason": "Sales Return - Defective Item",
            "items": [
                {
                    "product_name": "Test Product",
                    "hsn_code": "6109",
                    "quantity": 1,
                    "rate": 1000,
                    "gst_rate": 12
                }
            ],
            "taxable_amount": 1000,
            "total_cgst": 60,
            "total_sgst": 60,
            "total_igst": 0,
            "total_gst": 120,
            "total_amount": 1120
        }
        
        response = requests.post(f"{BASE_URL}/api/admin/credit-notes", json=note_data, headers=headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        assert "credit_note_number" in data
        assert data["message"] == "Credit note created"
        print(f"Created credit note: {data['credit_note_number']}")


class TestGSTRReports:
    """GSTR Reports tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_get_gstr1_report(self, headers):
        """Test GET /api/admin/gstr-reports/gstr1 - Get GSTR-1 report"""
        response = requests.get(f"{BASE_URL}/api/admin/gstr-reports/gstr1", headers=headers, params={
            "month": 12,
            "year": 2025
        })
        assert response.status_code == 200
        data = response.json()
        
        assert "period" in data
        assert "b2b" in data
        assert "b2c_small" in data
        assert "summary" in data
        
        print(f"GSTR-1 Report for {data['period']}:")
        print(f"  Total Invoices: {data['summary']['total_invoices']}")
        print(f"  Total Taxable: ₹{data['summary']['total_taxable']}")
        print(f"  Total GST: ₹{data['summary']['total_gst']}")
    
    def test_get_gstr3b_report(self, headers):
        """Test GET /api/admin/gstr-reports/gstr3b - Get GSTR-3B report"""
        response = requests.get(f"{BASE_URL}/api/admin/gstr-reports/gstr3b", headers=headers, params={
            "month": 12,
            "year": 2025
        })
        assert response.status_code == 200
        data = response.json()
        
        assert "period" in data
        assert "outward_supplies" in data
        assert "itc_available" in data
        assert "net_tax_payable" in data
        
        print(f"GSTR-3B Report for {data['period']}:")
        print(f"  Outward Tax: ₹{data['outward_supplies']['total']}")
        print(f"  ITC Available: ₹{data['itc_available']['total']}")
        print(f"  Net Tax Payable: ₹{data['net_tax_payable']['total']}")


class TestBankReconciliation:
    """Bank Reconciliation tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_get_bank_statements_list(self, headers):
        """Test GET /api/admin/bank-reconciliation/statements - List statements"""
        response = requests.get(f"{BASE_URL}/api/admin/bank-reconciliation/statements", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} bank statements")
    
    def test_upload_bank_statement(self, headers):
        """Test POST /api/admin/bank-reconciliation/upload - Upload CSV statement"""
        # Create a simple CSV content
        csv_content = """Date,Description,Reference,Debit,Credit,Balance
2025-12-01,Opening Balance,,,0,50000
2025-12-02,Payment Received,REF001,,5000,55000
2025-12-03,Supplier Payment,REF002,3000,,52000
2025-12-04,Sales Deposit,REF003,,10000,62000"""
        
        files = {
            'file': ('test_statement.csv', csv_content, 'text/csv')
        }
        
        response = requests.post(
            f"{BASE_URL}/api/admin/bank-reconciliation/upload",
            headers=headers,
            files=files
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        assert "statement_id" in data
        assert data["transactions_count"] == 4
        TestBankReconciliation.test_statement_id = data["statement_id"]
        print(f"Uploaded statement: {data['statement_id']} with {data['transactions_count']} transactions")
    
    def test_get_statement_details(self, headers):
        """Test GET /api/admin/bank-reconciliation/statements/{id} - Get statement details"""
        statement_id = getattr(TestBankReconciliation, 'test_statement_id', None)
        if not statement_id:
            pytest.skip("No test statement uploaded")
        
        response = requests.get(f"{BASE_URL}/api/admin/bank-reconciliation/statements/{statement_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "transactions" in data
        assert len(data["transactions"]) == 4
        print(f"Statement has {len(data['transactions'])} transactions")


class TestCleanup:
    """Cleanup test data"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        return response.json()["token"]
    
    @pytest.fixture(scope="class")
    def headers(self, admin_token):
        return {"Authorization": f"Bearer {admin_token}"}
    
    def test_cleanup_test_campaigns(self, headers):
        """Delete test QR campaigns"""
        response = requests.get(f"{BASE_URL}/api/admin/qr-campaigns", headers=headers)
        if response.status_code == 200:
            campaigns = response.json()
            test_campaigns = [c for c in campaigns if c.get("name", "").startswith("TEST_")]
            
            for campaign in test_campaigns:
                delete_response = requests.delete(
                    f"{BASE_URL}/api/admin/qr-campaigns/{campaign['id']}", 
                    headers=headers
                )
                if delete_response.status_code == 200:
                    print(f"Deleted test campaign: {campaign['name']}")
            
            print(f"Cleaned up {len(test_campaigns)} test campaigns")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
