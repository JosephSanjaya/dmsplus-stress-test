import http from 'k6/http';
import { check, sleep } from 'k6';
import { ENDPOINTS, authHeaders } from '../config/config.js';
import { getAuthToken } from '../utils/auth.js';

/**
 * Payment scenarios
 * Tests payment methods, subscription packages, orders, and video purchases
 */
export function paymentScenarios() {
  const token = getAuthToken();
  if (!token) return;
  
  const scenario = Math.random();
  
  if (scenario < 0.4) {
    // 40% - View payment methods
    testPaymentMethods(token);
  } else if (scenario < 0.7) {
    // 30% - View subscription packages
    testSubscriptionPackages(token);
  } else if (scenario < 0.85) {
    // 15% - View orders
    testOrders(token);
  } else {
    // 15% - View vouchers
    testVouchers(token);
  }
}

/**
 * Test payment methods endpoint
 */
function testPaymentMethods(token) {
  const res = http.get(ENDPOINTS.paymentMethods, { 
    headers: authHeaders(token),
    tags: { name: 'PaymentMethods' },
  });
  
  check(res, {
    'payment methods status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test subscription packages endpoint
 */
function testSubscriptionPackages(token) {
  const res = http.get(ENDPOINTS.subscriptionPackages, { 
    headers: authHeaders(token),
    tags: { name: 'SubscriptionPackages' },
  });
  
  check(res, {
    'subscription packages status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test orders endpoints
 */
function testOrders(token) {
  const endpoint = Math.random() < 0.7 ? ENDPOINTS.orders : ENDPOINTS.ordersPending;
  const name = endpoint === ENDPOINTS.orders ? 'Orders' : 'OrdersPending';
  
  const res = http.get(endpoint, { 
    headers: authHeaders(token),
    tags: { name },
  });
  
  check(res, {
    'orders status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test vouchers endpoint
 */
function testVouchers(token) {
  const res = http.get(ENDPOINTS.vouchers, { 
    headers: authHeaders(token),
    tags: { name: 'Vouchers' },
  });
  
  check(res, {
    'vouchers status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test create payment (write operation - use sparingly)
 */
export function testCreatePayment(token) {
  const payload = JSON.stringify({
    package_id: 1,
    payment_method: 'qris',
  });
  
  const res = http.post(ENDPOINTS.createPayment, payload, { 
    headers: authHeaders(token),
    tags: { name: 'CreatePayment' },
  });
  
  check(res, {
    'create payment responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}

/**
 * Test create QRIS payment
 */
export function testCreateQRISPayment(token) {
  const payload = JSON.stringify({
    package_id: 1,
    amount: 50000,
  });
  
  const res = http.post(ENDPOINTS.createQRIS, payload, { 
    headers: authHeaders(token),
    tags: { name: 'CreateQRIS' },
  });
  
  check(res, {
    'create QRIS responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}

/**
 * Test validate voucher
 */
export function testValidateVoucher(token) {
  const payload = JSON.stringify({
    voucher_code: 'TEST2024',
  });
  
  const res = http.post(ENDPOINTS.validateVoucher, payload, { 
    headers: authHeaders(token),
    tags: { name: 'ValidateVoucher' },
  });
  
  check(res, {
    'validate voucher responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test buy video
 */
export function testBuyVideo(token) {
  const payload = JSON.stringify({
    video_id: Math.floor(Math.random() * 100) + 1,
    payment_method: 'qris',
  });
  
  const res = http.post(ENDPOINTS.buyVideo, payload, { 
    headers: authHeaders(token),
    tags: { name: 'BuyVideo' },
  });
  
  check(res, {
    'buy video responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}

/**
 * Test rent video
 */
export function testRentVideo(token) {
  const payload = JSON.stringify({
    video_id: Math.floor(Math.random() * 100) + 1,
    rental_period: 7,
    payment_method: 'qris',
  });
  
  const res = http.post(ENDPOINTS.rentVideo, payload, { 
    headers: authHeaders(token),
    tags: { name: 'RentVideo' },
  });
  
  check(res, {
    'rent video responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}

/**
 * Test track video play
 */
export function testTrackPlay(token) {
  const payload = JSON.stringify({
    video_id: Math.floor(Math.random() * 100) + 1,
    duration: 120,
  });
  
  const res = http.post(ENDPOINTS.trackPlay, payload, { 
    headers: authHeaders(token),
    tags: { name: 'TrackPlay' },
  });
  
  check(res, {
    'track play responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test merchandise endpoint
 */
export function testMerchandise(token) {
  const res = http.get(ENDPOINTS.merchandise, { 
    headers: authHeaders(token),
    tags: { name: 'Merchandise' },
  });
  
  check(res, {
    'merchandise status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}
