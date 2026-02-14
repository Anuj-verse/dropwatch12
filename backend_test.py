#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time
import random
import string

class DropWatchAPITester:
    def __init__(self, base_url="https://price-watch-9.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.test_user_email = f"test_{random.randint(1000, 9999)}@example.com"
        self.test_password = "TestPass123!"

    def log_result(self, test_name, success, response=None, error_msg=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}: PASSED")
        else:
            print(f"❌ {test_name}: FAILED")
            if error_msg:
                print(f"   Error: {error_msg}")
            if response:
                print(f"   Response: {response.status_code} - {response.text[:200]}")
            self.failed_tests.append({"test": test_name, "error": error_msg})

    def test_basic_connectivity(self):
        """Test if the API is accessible"""
        print("\n🔍 Testing Basic Connectivity...")
        try:
            response = requests.get(f"{self.base_url}/", timeout=10)
            success = response.status_code in [200, 404, 405]
            self.log_result("Basic Connectivity", success, response)
            return success
        except Exception as e:
            self.log_result("Basic Connectivity", False, error_msg=str(e))
            return False

    def test_user_registration(self):
        """Test user registration"""
        print("\n🔍 Testing User Registration...")
        try:
            payload = {
                "email": self.test_user_email,
                "password": self.test_password
            }
            response = requests.post(
                f"{self.api_url}/auth/register", 
                json=payload,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                self.token = data.get('token')
                self.user_id = data.get('user', {}).get('id')
            
            self.log_result("User Registration", success, response)
            return success
        except Exception as e:
            self.log_result("User Registration", False, error_msg=str(e))
            return False

    def test_user_login(self):
        """Test user login"""
        print("\n🔍 Testing User Login...")
        try:
            payload = {
                "email": self.test_user_email,
                "password": self.test_password
            }
            response = requests.post(
                f"{self.api_url}/auth/login", 
                json=payload,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                if not self.token:  # Only update if not already set
                    self.token = data.get('token')
                    self.user_id = data.get('user', {}).get('id')
            
            self.log_result("User Login", success, response)
            return success
        except Exception as e:
            self.log_result("User Login", False, error_msg=str(e))
            return False

    def test_auth_me(self):
        """Test get current user endpoint"""
        print("\n🔍 Testing Auth Me...")
        if not self.token:
            self.log_result("Auth Me", False, error_msg="No auth token available")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{self.api_url}/auth/me", headers=headers, timeout=10)
            
            success = response.status_code == 200
            self.log_result("Auth Me", success, response)
            return success
        except Exception as e:
            self.log_result("Auth Me", False, error_msg=str(e))
            return False

    def test_product_search(self):
        """Test product search without query"""
        print("\n🔍 Testing Product Search (No Query)...")
        try:
            response = requests.get(f"{self.api_url}/products/search", timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = isinstance(data, list) and len(data) > 0
                print(f"   Found {len(data)} products")
            
            self.log_result("Product Search (No Query)", success, response)
            return success, response.json() if success else []
        except Exception as e:
            self.log_result("Product Search (No Query)", False, error_msg=str(e))
            return False, []

    def test_product_search_with_query(self):
        """Test product search with query"""
        print("\n🔍 Testing Product Search (With Query)...")
        try:
            response = requests.get(f"{self.api_url}/products/search?q=iPhone", timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = isinstance(data, list)
                print(f"   Found {len(data)} products for 'iPhone'")
            
            self.log_result("Product Search (With Query)", success, response)
            return success
        except Exception as e:
            self.log_result("Product Search (With Query)", False, error_msg=str(e))
            return False

    def test_product_details(self, product_id):
        """Test getting product details"""
        print(f"\n🔍 Testing Product Details ({product_id})...")
        try:
            response = requests.get(f"{self.api_url}/products/{product_id}", timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = 'product_id' in data and 'prices' in data
                print(f"   Product: {data.get('name', 'Unknown')}")
                print(f"   Prices from {len(data.get('prices', []))} sources")
            
            self.log_result(f"Product Details ({product_id})", success, response)
            return success
        except Exception as e:
            self.log_result(f"Product Details ({product_id})", False, error_msg=str(e))
            return False

    def test_track_product(self, product_id):
        """Test tracking a product"""
        print(f"\n🔍 Testing Track Product ({product_id})...")
        if not self.token:
            self.log_result(f"Track Product ({product_id})", False, error_msg="No auth token")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.post(
                f"{self.api_url}/track?product_id={product_id}", 
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            self.log_result(f"Track Product ({product_id})", success, response)
            return success
        except Exception as e:
            self.log_result(f"Track Product ({product_id})", False, error_msg=str(e))
            return False

    def test_list_tracked_products(self):
        """Test listing tracked products"""
        print("\n🔍 Testing List Tracked Products...")
        if not self.token:
            self.log_result("List Tracked Products", False, error_msg="No auth token")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{self.api_url}/track/list", headers=headers, timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                print(f"   Tracking {len(data)} products")
            
            self.log_result("List Tracked Products", success, response)
            return success
        except Exception as e:
            self.log_result("List Tracked Products", False, error_msg=str(e))
            return False

    def test_price_history(self, product_id):
        """Test getting price history"""
        print(f"\n🔍 Testing Price History ({product_id})...")
        try:
            response = requests.get(f"{self.api_url}/products/{product_id}/history", timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                print(f"   Found {len(data)} price history entries")
            
            self.log_result(f"Price History ({product_id})", success, response)
            return success
        except Exception as e:
            self.log_result(f"Price History ({product_id})", False, error_msg=str(e))
            return False

    def test_get_alerts(self):
        """Test getting user alerts"""
        print("\n🔍 Testing Get Alerts...")
        if not self.token:
            self.log_result("Get Alerts", False, error_msg="No auth token")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{self.api_url}/alerts", headers=headers, timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                print(f"   Found {len(data)} alerts")
            
            self.log_result("Get Alerts", success, response)
            return success
        except Exception as e:
            self.log_result("Get Alerts", False, error_msg=str(e))
            return False

    def test_subscription_checkout(self):
        """Test creating subscription checkout"""
        print("\n🔍 Testing Subscription Checkout...")
        if not self.token:
            self.log_result("Subscription Checkout", False, error_msg="No auth token")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            payload = {
                "plan": "pro",
                "origin_url": "https://price-watch-9.preview.emergentagent.com"
            }
            response = requests.post(
                f"{self.api_url}/subscription/create-checkout",
                json=payload,
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = 'url' in data and 'session_id' in data
                print(f"   Checkout URL created: {data.get('url', '')[:50]}...")
            
            self.log_result("Subscription Checkout", success, response)
            return success
        except Exception as e:
            self.log_result("Subscription Checkout", False, error_msg=str(e))
            return False

    def test_untrack_product(self, product_id):
        """Test untracking a product"""
        print(f"\n🔍 Testing Untrack Product ({product_id})...")
        if not self.token:
            self.log_result(f"Untrack Product ({product_id})", False, error_msg="No auth token")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.delete(
                f"{self.api_url}/track/{product_id}",
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            self.log_result(f"Untrack Product ({product_id})", success, response)
            return success
        except Exception as e:
            self.log_result(f"Untrack Product ({product_id})", False, error_msg=str(e))
            return False

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting DropWatch API Test Suite")
        print(f"🌐 Testing against: {self.base_url}")
        print("=" * 50)
        
        # Basic connectivity
        if not self.test_basic_connectivity():
            print("❌ Cannot reach the API. Stopping tests.")
            return self.get_summary()
        
        # Authentication flow
        auth_success = self.test_user_registration() or self.test_user_login()
        if auth_success:
            self.test_auth_me()
        
        # Product search and details
        products_success, products = self.test_product_search()
        self.test_product_search_with_query()
        
        test_product_id = None
        if products and len(products) > 0:
            test_product_id = products[0]['product_id']
            self.test_product_details(test_product_id)
            self.test_price_history(test_product_id)
        
        # Product tracking (requires auth)
        if auth_success and test_product_id:
            track_success = self.test_track_product(test_product_id)
            self.test_list_tracked_products()
            if track_success:
                self.test_untrack_product(test_product_id)
        
        # User alerts
        if auth_success:
            self.test_get_alerts()
            self.test_subscription_checkout()
        
        return self.get_summary()

    def get_summary(self):
        """Get test summary"""
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failure in self.failed_tests:
                print(f"  - {failure['test']}: {failure['error']}")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.failed_tests,
            "success_rate": round(self.tests_passed/self.tests_run*100, 1) if self.tests_run > 0 else 0
        }

def main():
    tester = DropWatchAPITester()
    result = tester.run_all_tests()
    
    # Return exit code based on success rate
    if result["success_rate"] >= 80:
        print(f"\n🎉 API tests mostly successful ({result['success_rate']}%)")
        return 0
    else:
        print(f"\n⚠️ API tests have issues ({result['success_rate']}%)")
        return 1

if __name__ == "__main__":
    sys.exit(main())