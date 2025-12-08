import http from 'k6/http';
import { check, sleep } from 'k6';
import { ENDPOINTS, authHeaders } from '../config/config.js';
import { getAuthToken } from '../utils/auth.js';

/**
 * User management scenarios
 * Tests user profile, badges, and account operations
 */
export function userScenarios() {
  const token = getAuthToken();
  if (!token) return;
  
  const scenario = Math.random();
  
  if (scenario < 0.5) {
    // 50% - Refresh user data
    testUserRefresh(token);
  } else if (scenario < 0.8) {
    // 30% - View badges
    testBadges(token);
  } else {
    // 20% - View profile
    testProfile(token);
  }
}

/**
 * Test user refresh endpoint
 */
function testUserRefresh(token) {
  const res = http.get(ENDPOINTS.userRefresh, { 
    headers: authHeaders(token),
    tags: { name: 'UserRefresh' },
  });
  
  check(res, {
    'user refresh status 200': (r) => r.status === 200,
    'user refresh has data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.success && body.data;
      } catch (e) {
        return false;
      }
    },
  });
  
  sleep(0.3);
}

/**
 * Test badges endpoint
 */
function testBadges(token) {
  const res = http.get(ENDPOINTS.badges, { 
    headers: authHeaders(token),
    tags: { name: 'Badges' },
  });
  
  check(res, {
    'badges status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test profile update (PUT with minimal body - caption field)
 * Note: User profile endpoint only supports PUT method
 */
function testProfile(token) {
  const payload = JSON.stringify({
    caption: 'Stress test user'
  });
  
  const res = http.put(ENDPOINTS.userProfile, payload, { 
    headers: authHeaders(token),
    tags: { name: 'ProfileUpdate' },
  });
  
  check(res, {
    'profile update status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test profile update with more fields (write operation - use sparingly)
 */
export function testUpdateProfile(token) {
  const payload = JSON.stringify({
    caption: 'Stress test user - full update'
  });
  
  const res = http.put(ENDPOINTS.userProfile, payload, { 
    headers: authHeaders(token),
    tags: { name: 'ProfileUpdate' },
  });
  
  check(res, {
    'profile update status 200': (r) => r.status === 200,
  });
  
  sleep(0.5);
}

/**
 * Test change password (write operation - use sparingly)
 */
export function testChangePassword(token) {
  const payload = JSON.stringify({
    old_password: 'oldpassword123',
    new_password: 'newpassword123',
  });
  
  const res = http.put(ENDPOINTS.changePassword, payload, { 
    headers: authHeaders(token),
    tags: { name: 'ChangePassword' },
  });
  
  check(res, {
    'change password responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}
