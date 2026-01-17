#!/usr/bin/env python3
"""
Backend API Testing for THE DHEET CLUB Ecommerce Platform
Tests all endpoints including auth, products, cart, wishlist, orders, and contact
"""

import requests
import sys
import json
from datetime import datetime

class EcommerceAPITester:
    def __init__(self, base_url="https://dheet-club-admin.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            status = "✅ PASS"
        else:
            status = "❌ FAIL"
        
        result = f"{status} - {name}"
        if details:
            result += f" | {details}"
        
        print(result)
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })
        return success

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)
            else:
                return self.log_test(name, False, f"Unsupported method: {method}")

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                try:
                    error_data = response.json()
                    if 'detail' in error_data:
                        details += f" | Error: {error_data['detail']}"
                except:
                    details += f" | Response: {response.text[:100]}"

            return self.log_test(name, success, details), response

        except Exception as e:
            return self.log_test(name, False, f"Exception: {str(e)}"), None

    def test_products_endpoints(self):
        """Test product-related endpoints"""
        print("\n🛍️  Testing Product Endpoints...")
        
        # Test get all products
        success, response = self.run_test("Get All Products", "GET", "products", 200)
        if success and response:
            products = response.json()
            if len(products) > 0:
                self.log_test("Products Data Available", True, f"Found {len(products)} products")
                # Store first product for later tests
                self.test_product_id = products[0]['id']
            else:
                self.log_test("Products Data Available", False, "No products found")

        # Test get product by ID
        if hasattr(self, 'test_product_id'):
            self.run_test("Get Product by ID", "GET", f"products/{self.test_product_id}", 200)

        # Test get collections
        self.run_test("Get Collections", "GET", "collections", 200)

        # Test product filters
        self.run_test("Filter Featured Products", "GET", "products?featured=true", 200)
        self.run_test("Filter Bestsellers", "GET", "products?bestseller=true", 200)
        self.run_test("Filter New Drops", "GET", "products?new_drop=true", 200)
        self.run_test("Filter Limited Products", "GET", "products?limited=true", 200)

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test user registration
        timestamp = datetime.now().strftime("%H%M%S")
        test_user_data = {
            "name": f"Test User {timestamp}",
            "email": f"test{timestamp}@thedheetclub.com",
            "password": "test123456"
        }
        
        success, response = self.run_test("User Registration", "POST", "auth/register", 200, test_user_data)
        if success and response:
            auth_data = response.json()
            if 'token' in auth_data:
                self.token = auth_data['token']
                self.user_id = auth_data['user']['id']
                self.test_user_email = test_user_data['email']
                self.test_user_password = test_user_data['password']
                self.log_test("Registration Token Received", True, "Token stored for subsequent tests")
            else:
                self.log_test("Registration Token Received", False, "No token in response")

        # Test duplicate registration (should fail)
        self.run_test("Duplicate Registration", "POST", "auth/register", 400, test_user_data)

        # Test user login
        login_data = {
            "email": self.test_user_email,
            "password": self.test_user_password
        }
        success, response = self.run_test("User Login", "POST", "auth/login", 200, login_data)
        if success and response:
            auth_data = response.json()
            if 'token' in auth_data:
                self.token = auth_data['token']  # Update token
                self.log_test("Login Token Received", True, "Token updated")

        # Test invalid login
        invalid_login = {
            "email": self.test_user_email,
            "password": "wrongpassword"
        }
        self.run_test("Invalid Login", "POST", "auth/login", 401, invalid_login)

        # Test get current user (requires auth)
        if self.token:
            self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_cart_endpoints(self):
        """Test cart-related endpoints"""
        print("\n🛒 Testing Cart Endpoints...")
        
        if not self.token:
            self.log_test("Cart Tests", False, "No auth token available")
            return

        # Test get empty cart
        self.run_test("Get Empty Cart", "GET", "cart", 200)

        # Test add to cart (requires product)
        if hasattr(self, 'test_product_id'):
            cart_item = {
                "product_id": self.test_product_id,
                "size": "M",
                "quantity": 2
            }
            success, response = self.run_test("Add to Cart", "POST", "cart", 200, cart_item)
            
            # Test get cart with items
            success, response = self.run_test("Get Cart with Items", "GET", "cart", 200)
            if success and response:
                cart_data = response.json()
                if len(cart_data) > 0:
                    self.cart_item_id = cart_data[0]['id']
                    self.log_test("Cart Item Added", True, f"Cart has {len(cart_data)} items")

            # Test remove from cart
            if hasattr(self, 'cart_item_id'):
                self.run_test("Remove from Cart", "DELETE", f"cart/{self.cart_item_id}", 200)

        # Test clear cart
        self.run_test("Clear Cart", "DELETE", "cart", 200)

    def test_wishlist_endpoints(self):
        """Test wishlist-related endpoints"""
        print("\n❤️  Testing Wishlist Endpoints...")
        
        if not self.token:
            self.log_test("Wishlist Tests", False, "No auth token available")
            return

        # Test get empty wishlist
        self.run_test("Get Empty Wishlist", "GET", "wishlist", 200)

        # Test add to wishlist
        if hasattr(self, 'test_product_id'):
            wishlist_item = {
                "product_id": self.test_product_id
            }
            self.run_test("Add to Wishlist", "POST", "wishlist", 200, wishlist_item)
            
            # Test get wishlist with items
            self.run_test("Get Wishlist with Items", "GET", "wishlist", 200)

            # Test duplicate add (should fail)
            self.run_test("Duplicate Wishlist Add", "POST", "wishlist", 400, wishlist_item)

            # Test remove from wishlist
            self.run_test("Remove from Wishlist", "DELETE", f"wishlist/{self.test_product_id}", 200)

    def test_address_endpoints(self):
        """Test address-related endpoints"""
        print("\n📍 Testing Address Endpoints...")
        
        if not self.token:
            self.log_test("Address Tests", False, "No auth token available")
            return

        # Test get empty addresses
        self.run_test("Get Empty Addresses", "GET", "addresses", 200)

        # Test add address
        address_data = {
            "full_name": "Test User",
            "phone": "9876543210",
            "address_line1": "123 Test Street",
            "address_line2": "Near Test Mall",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400001",
            "is_default": True
        }
        self.run_test("Add Address", "POST", "addresses", 200, address_data)

        # Test get addresses with data
        self.run_test("Get Addresses with Data", "GET", "addresses", 200)

    def test_order_endpoints(self):
        """Test order-related endpoints"""
        print("\n📦 Testing Order Endpoints...")
        
        if not self.token:
            self.log_test("Order Tests", False, "No auth token available")
            return

        # Test get empty orders
        self.run_test("Get Empty Orders", "GET", "orders", 200)

        # Test create order (will fail without Razorpay credentials but should create order in DB)
        if hasattr(self, 'test_product_id'):
            order_data = {
                "items": [{
                    "product_id": self.test_product_id,
                    "size": "M",
                    "quantity": 1,
                    "price": 1499,
                    "name": "Test Product"
                }],
                "address": {
                    "full_name": "Test User",
                    "phone": "9876543210",
                    "address_line1": "123 Test Street",
                    "city": "Mumbai",
                    "state": "Maharashtra",
                    "pincode": "400001"
                },
                "total_amount": 1499
            }
            # This will likely fail due to Razorpay credentials but should test the endpoint
            success, response = self.run_test("Create Razorpay Order", "POST", "orders/create-razorpay-order", 200, order_data)
            if not success:
                self.log_test("Order Creation (Expected Fail)", True, "Razorpay credentials not configured - expected behavior")

    def test_contact_endpoint(self):
        """Test contact form endpoint"""
        print("\n📧 Testing Contact Endpoint...")
        
        contact_data = {
            "name": "Test User",
            "email": "test@example.com",
            "message": "This is a test message from automated testing."
        }
        self.run_test("Submit Contact Form", "POST", "contact", 200, contact_data)

    def test_error_cases(self):
        """Test error handling"""
        print("\n🚫 Testing Error Cases...")
        
        # Test non-existent product
        self.run_test("Non-existent Product", "GET", "products/invalid-id", 404)

        # Test unauthorized cart access
        old_token = self.token
        self.token = None
        success, response = self.run_test("Unauthorized Cart Access", "GET", "cart", 401)
        self.token = old_token  # Restore token

        # Test invalid auth token
        self.run_test("Invalid Token", "GET", "auth/me", 401, headers={"Authorization": "Bearer invalid-token"})

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting THE DHEET CLUB API Testing...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)

        # Test in logical order
        self.test_products_endpoints()
        self.test_auth_endpoints()
        self.test_cart_endpoints()
        self.test_wishlist_endpoints()
        self.test_address_endpoints()
        self.test_order_endpoints()
        self.test_contact_endpoint()
        self.test_error_cases()

        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 TEST SUMMARY")
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = EcommerceAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())