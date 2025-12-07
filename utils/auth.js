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
  
  const res = http.post(ENDPOINTS.login, payload, { headers: HEADERS });
  
  const success = check(res, {
    'login successful': (r) => r.status === 200,
    'token received': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.data && body.data.token;
      } catch (e) {
        return false;
      }
    },
  });
  
  if (success) {
    try {
      const body = JSON.parse(res.body);
      cachedToken = body.data.token;
      // Cache token for 50 minutes (assuming 1 hour expiry)
      tokenExpiry = now + (50 * 60 * 1000);
      return cachedToken;
    } catch (e) {
      console.error('Failed to parse login response:', e);
    }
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
