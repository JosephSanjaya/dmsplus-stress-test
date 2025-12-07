import http from 'k6/http';
import { check, sleep } from 'k6';
import { ENDPOINTS, HEADERS, TEST_USERS } from '../config/config.js';

/**
 * Authentication scenarios
 * Tests login, registration, OTP verification, and password reset flows
 */
export function authScenarios() {
  const scenario = Math.random();
  
  if (scenario < 0.7) {
    // 70% - Login flow
    testLogin();
  } else if (scenario < 0.85) {
    // 15% - Forgot password flow
    testForgotPassword();
  } else {
    // 15% - Social login
    testSocialLogin();
  }
}

/**
 * Test standard email/password login
 */
function testLogin() {
  const payload = JSON.stringify({
    email: TEST_USERS.email,
    password: TEST_USERS.password,
  });
  
  const res = http.post(ENDPOINTS.login, payload, { 
    headers: HEADERS,
    tags: { name: 'Login' },
  });
  
  check(res, {
    'login status 200': (r) => r.status === 200,
    'login has token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.success && body.data && body.data.token;
      } catch (e) {
        return false;
      }
    },
  });
  
  sleep(0.5);
}

/**
 * Test forgot password flow
 */
function testForgotPassword() {
  const payload = JSON.stringify({
    email: TEST_USERS.email,
  });
  
  const res = http.post(ENDPOINTS.forgotPassword, payload, { 
    headers: HEADERS,
    tags: { name: 'ForgotPassword' },
  });
  
  check(res, {
    'forgot password status 200': (r) => r.status === 200,
  });
  
  sleep(0.5);
}

/**
 * Test social login (Google/Apple)
 */
function testSocialLogin() {
  const payload = JSON.stringify({
    provider: 'google',
    token: 'mock_social_token',
    email: TEST_USERS.email,
  });
  
  const res = http.post(ENDPOINTS.socialLogin, payload, { 
    headers: HEADERS,
    tags: { name: 'SocialLogin' },
  });
  
  // Social login might fail with mock token, just check response
  check(res, {
    'social login responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}

/**
 * Test OTP verification flow
 */
export function testOTPVerification() {
  const payload = JSON.stringify({
    email: TEST_USERS.email,
    otp: '123456',
  });
  
  const res = http.post(ENDPOINTS.verifyOtp, payload, { 
    headers: HEADERS,
    tags: { name: 'VerifyOTP' },
  });
  
  check(res, {
    'verify OTP responded': (r) => r.status !== 0,
  });
  
  sleep(0.5);
}

/**
 * Test OTP resend
 */
export function testResendOTP() {
  const payload = JSON.stringify({
    email: TEST_USERS.email,
  });
  
  const res = http.post(ENDPOINTS.resendOtp, payload, { 
    headers: HEADERS,
    tags: { name: 'ResendOTP' },
  });
  
  check(res, {
    'resend OTP status 200': (r) => r.status === 200,
  });
  
  sleep(0.5);
}
