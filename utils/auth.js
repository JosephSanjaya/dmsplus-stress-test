import http from 'k6/http';
import { check } from 'k6';
import { ENDPOINTS, HEADERS, TEST_USERS } from '../config/config.js';

// Shared token storage (per VU)
let cachedToken = null;
let tokenExpiry = 0;

/**
 * Get or refresh authentication token
 */
export function getAuthToken() {
  const now = Date.now();
  
  // Return cached token if still valid
  if (cachedToken && now < tokenExpiry) {
    return cachedToken;
  }
  
  // Login to get new token
  const payload = JSON.stringify({
    email: TEST_USERS.email,
    password: TEST_USERS.password,
  });
  
  console.log(`[AUTH] Attempting login to: ${ENDPOINTS.login}`);
  console.log(`[AUTH] Using credentials - Email: ${TEST_USERS.email}`);
  
  // Force responseType to 'text' to ensure we get the body even if discardResponseBodies is true
  const res = http.post(ENDPOINTS.login, payload, { 
    headers: HEADERS,
    responseType: 'text'
  });
  
  // Log response details
  console.log(`[AUTH] Response status: ${res.status}`);
  console.log(`[AUTH] Response body length: ${res.body ? res.body.length : 0}`);
  console.log(`[AUTH] Response body type: ${typeof res.body}`);
  if (res.body && res.body.length < 500) {
    console.log(`[AUTH] Response body: ${res.body}`);
  } else if (res.body) {
    console.log(`[AUTH] Response body (truncated): ${res.body.substring(0, 200)}...`);
  } else {
    console.log(`[AUTH] Response body is null or empty`);
  }
  
  if (res.status !== 200) {
    console.error(`[AUTH ERROR] Login failed with status ${res.status}`);
    console.error(`[AUTH ERROR] Response: ${res.body}`);
    if (res.error) {
      console.error(`[AUTH ERROR] Error details: ${res.error}`);
    }
  }
  
  // Check if we got a successful response
  if (res.status === 200 && res.body) {
    try {
      const body = JSON.parse(res.body);
      // Token can be at root level or in data object
      const token = body.token || (body.data && body.data.token);
      
      if (token) {
        cachedToken = token;
        // Cache token for 50 minutes (assuming 1 hour expiry)
        tokenExpiry = now + (50 * 60 * 1000);
        console.log(`[AUTH] Login successful, token cached`);
        
        // Run checks for metrics
        check(res, {
          'login successful': (r) => r.status === 200,
          'token received': (r) => true,
        });
        
        return cachedToken;
      } else {
        console.error(`[AUTH ERROR] No token found in response`);
        check(res, {
          'login successful': (r) => r.status === 200,
          'token received': (r) => false,
        });
      }
    } catch (e) {
      console.error(`[AUTH ERROR] Failed to parse login response: ${e.message}`);
      check(res, {
        'login successful': (r) => r.status === 200,
        'token received': (r) => false,
      });
    }
  } else {
    console.error(`[AUTH ERROR] Login failed - Status: ${res.status}, Body empty: ${!res.body}`);
    check(res, {
      'login successful': (r) => false,
      'token received': (r) => false,
    });
  }
  
  return null;
}

/**
 * Clear cached token (useful for testing re-authentication)
 */
export function clearAuthToken() {
  cachedToken = null;
  tokenExpiry = 0;
}
