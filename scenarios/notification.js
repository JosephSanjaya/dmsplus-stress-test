import http from 'k6/http';
import { check, sleep } from 'k6';
import { ENDPOINTS, authHeaders } from '../config/config.js';
import { getAuthToken } from '../utils/auth.js';

/**
 * Notification scenarios
 * Tests notification history, registration, and tracking
 */
export function notificationScenarios() {
  const token = getAuthToken();
  if (!token) return;
  
  const scenario = Math.random();
  
  if (scenario < 0.6) {
    // 60% - View notification history
    testNotificationHistory(token);
  } else if (scenario < 0.8) {
    // 20% - Register FCM token
    testRegisterToken(token);
  } else {
    // 20% - Mark notifications as read
    testMarkAllRead(token);
  }
}

/**
 * Test notification history endpoint
 */
function testNotificationHistory(token) {
  const res = http.get(ENDPOINTS.notificationHistory, { 
    headers: authHeaders(token),
    tags: { name: 'NotificationHistory' },
  });
  
  check(res, {
    'notification history status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test register FCM token
 */
function testRegisterToken(token) {
  const payload = JSON.stringify({
    fcm_token: `test_token_${Math.random().toString(36).substring(7)}`,
    device_type: 'android',
  });
  
  const res = http.post(ENDPOINTS.registerToken, payload, { 
    headers: authHeaders(token),
    tags: { name: 'RegisterToken' },
  });
  
  check(res, {
    'register token responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test mark all notifications as read
 */
function testMarkAllRead(token) {
  const res = http.put(ENDPOINTS.markAllRead, null, { 
    headers: authHeaders(token),
    tags: { name: 'MarkAllRead' },
  });
  
  check(res, {
    'mark all read responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test mark single notification as read
 */
export function testMarkRead(token, notificationId = 1) {
  const res = http.put(ENDPOINTS.markRead(notificationId), null, { 
    headers: authHeaders(token),
    tags: { name: 'MarkRead' },
  });
  
  check(res, {
    'mark read responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test track notification click
 */
export function testTrackClick(token) {
  const payload = JSON.stringify({
    notification_id: Math.floor(Math.random() * 100) + 1,
    clicked_at: new Date().toISOString(),
  });
  
  const res = http.post(ENDPOINTS.trackClick, payload, { 
    headers: authHeaders(token),
    tags: { name: 'TrackClick' },
  });
  
  check(res, {
    'track click responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}
