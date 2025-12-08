import http from 'k6/http';
import { check, group } from 'k6';
import { Trend, Counter, Rate, Gauge } from 'k6/metrics';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';
import { generateHTMLReport } from './utils/report.js';

// Configuration
const BASE_URL = __ENV.BASE_URL || 'https://server.dmsplus.info';
const TEST_EMAIL = __ENV.TEST_EMAIL || 'last.outsider103@gmail.com';
const TEST_PASSWORD = __ENV.TEST_PASSWORD || 'Aa1234567';

const HEADERS = { 'Content-Type': 'application/json' };

// Custom k6 Metrics
const apiResponseTime = new Trend('api_response_time', true);
const apiSuccessRate = new Rate('api_success_rate');        // Our custom "endpoint works" rate
const serverErrorRate = new Rate('server_error_rate');      // Only 5xx errors (real server problems)
const apiRequestCount = new Counter('api_request_count');
const endpointsPassed = new Counter('endpoints_passed');
const endpointsFailed = new Counter('endpoints_failed');
const slowestEndpoint = new Gauge('slowest_endpoint_ms');
const fastestEndpoint = new Gauge('fastest_endpoint_ms');

// Category-specific metrics
const authResponseTime = new Trend('auth_response_time', true);
const contentResponseTime = new Trend('content_response_time', true);
const userResponseTime = new Trend('user_response_time', true);
const paymentResponseTime = new Trend('payment_response_time', true);
const streamingResponseTime = new Trend('streaming_response_time', true);

// Test results tracking
const results = {
  passed: 0,
  failed: 0,
  endpoints: [],
  slowest: { name: '', duration: 0 },
  fastest: { name: '', duration: Infinity }
};

export const options = {
  vus: 1,
  iterations: 1,
  // Set a reasonable timeout for the entire test
  duration: '2m',
  thresholds: {
    'http_req_duration': ['p(95)<5000'],
    'api_success_rate': ['rate>0.8'],           // Endpoints working as expected
    'server_error_rate': ['rate<0.1'],          // Real server errors (5xx) should be < 10%
    'api_response_time': ['p(95)<3000'],
    'auth_response_time': ['p(95)<2000'],
    'content_response_time': ['p(95)<1000'],
    'streaming_response_time': ['p(95)<2000'],  // Streaming should be fast
  },
};

// Helper to log and track results with custom metrics AND k6 checks
function logResult(name, res, expectedStatus, duration, category = 'general') {
  const status = res.status;
  const isServerError = status >= 500;
  
  // Use k6 check() to validate the response
  const checkName = `${name} - status ${expectedStatus}`;
  const passed = check(res, {
    [checkName]: (r) => {
      if (Array.isArray(expectedStatus)) {
        return expectedStatus.includes(r.status);
      }
      return r.status === expectedStatus;
    }
  });
  
  const icon = isServerError ? '🔴' : (passed ? '✅' : '❌');
  const statusNote = isServerError ? ' [SERVER ERROR]' : (status >= 400 && passed ? ' [Expected]' : '');
  console.log(`${icon} ${name}: ${status}${statusNote} (${duration.toFixed(0)}ms)`);
  
  // Track in results
  results.endpoints.push({ name, passed, status, duration, category, isServerError });
  if (passed && !isServerError) {
    results.passed++;
    endpointsPassed.add(1);
  } else {
    results.failed++;
    endpointsFailed.add(1);
  }
  
  // Update custom metrics
  apiResponseTime.add(duration);
  apiSuccessRate.add(passed && !isServerError ? 1 : 0);
  serverErrorRate.add(isServerError ? 1 : 0);  // Track real server errors separately
  apiRequestCount.add(1);
  
  // Track slowest/fastest
  if (duration > results.slowest.duration) {
    results.slowest = { name, duration };
    slowestEndpoint.add(duration);
  }
  if (duration < results.fastest.duration) {
    results.fastest = { name, duration };
    fastestEndpoint.add(duration);
  }
  
  // Category-specific metrics
  switch(category) {
    case 'auth': authResponseTime.add(duration); break;
    case 'content': contentResponseTime.add(duration); break;
    case 'user': userResponseTime.add(duration); break;
    case 'payment': paymentResponseTime.add(duration); break;
    case 'streaming': streamingResponseTime.add(duration); break;
  }
  
  return passed;
}

function authHeaders(token) {
  return { ...HEADERS, 'Authorization': `Bearer ${token}` };
}

export default function() {
  console.log('');
  console.log('='.repeat(70));
  console.log('🔍 API VALIDATION TEST - Pre-Stress Test Check');
  console.log('='.repeat(70));
  console.log(`Server: ${BASE_URL}`);
  console.log(`User: ${TEST_EMAIL}`);
  console.log('');

  let token = null;

  // ============ PUBLIC ENDPOINTS ============
  group('Public Endpoints', function() {
    console.log('\n📌 PUBLIC ENDPOINTS');
    console.log('-'.repeat(50));
    
    // Health Check
    let res = http.get(`${BASE_URL}/health`, { tags: { name: 'Health' } });
    logResult('Health Check', res, 200, res.timings.duration, 'public');
    
    // Version
    res = http.get(`${BASE_URL}/version`, { tags: { name: 'Version' } });
    logResult('Version', res, [200, 404], res.timings.duration, 'public');
  });

  // ============ AUTHENTICATION ============
  group('Authentication', function() {
    console.log('\n🔐 AUTHENTICATION');
    console.log('-'.repeat(50));
    
    // Login
    let res = http.post(`${BASE_URL}/api/login`, JSON.stringify({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    }), { headers: HEADERS, tags: { name: 'Login' } });
    
    const loginPassed = logResult('Login', res, 200, res.timings.duration, 'auth');
    
    if (loginPassed) {
      try {
        const body = JSON.parse(res.body);
        token = body.token || (body.data && body.data.token);
        console.log(`   Token: ${token ? 'Received ✓' : 'Missing ✗'}`);
      } catch (e) {
        console.log(`   Token: Parse error`);
      }
    }
    
    // Forgot Password
    res = http.post(`${BASE_URL}/api/forgot-password`, JSON.stringify({
      email: 'test-nonexistent@example.com',
    }), { headers: HEADERS, tags: { name: 'ForgotPassword' } });
    logResult('Forgot Password', res, 200, res.timings.duration, 'auth');
  });

  if (!token) {
    console.log('\n⚠️  No token - skipping authenticated endpoints');
    return;
  }

  // ============ CONTENT ENDPOINTS ============
  group('Content Endpoints', function() {
    console.log('\n📺 CONTENT ENDPOINTS');
    console.log('-'.repeat(50));
    
    // Banners
    let res = http.get(`${BASE_URL}/api/banners`, { headers: authHeaders(token), tags: { name: 'Banners' } });
    logResult('Banners', res, [200, 401], res.timings.duration, 'content');
    
    // Banners All
    res = http.get(`${BASE_URL}/api/banners/all`, { headers: authHeaders(token), tags: { name: 'BannersAll' } });
    logResult('Banners All', res, [200, 401], res.timings.duration, 'content');
    
    // Short Videos
    res = http.get(`${BASE_URL}/api/shortvideos`, { headers: authHeaders(token), tags: { name: 'ShortVideos' } });
    logResult('Short Videos', res, [200, 401], res.timings.duration, 'content');
    
    // Home Sections
    res = http.get(`${BASE_URL}/api/home/sections`, { headers: authHeaders(token), tags: { name: 'HomeSections' } });
    logResult('Home Sections', res, [200, 401], res.timings.duration, 'content');
    
    // Search
    res = http.get(`${BASE_URL}/api/search?q=test`, { headers: authHeaders(token), tags: { name: 'Search' } });
    logResult('Search', res, [200, 401], res.timings.duration, 'content');
    
    // Video Detail (using valid video ID 656)
    res = http.get(`${BASE_URL}/api/video/656`, { headers: authHeaders(token), tags: { name: 'VideoDetail' } });
    logResult('Video Detail', res, 200, res.timings.duration, 'content');
    
    // Special Videos
    res = http.get(`${BASE_URL}/api/videos/special-buy-rent`, { headers: authHeaders(token), tags: { name: 'SpecialVideos' } });
    logResult('Special Videos', res, 200, res.timings.duration, 'content');
  });

  // ============ USER ENDPOINTS ============
  group('User Endpoints', function() {
    console.log('\n👤 USER ENDPOINTS');
    console.log('-'.repeat(50));
    
    // User Refresh (this is the main endpoint for getting user data)
    let res = http.get(`${BASE_URL}/api/user/refresh`, { headers: authHeaders(token), tags: { name: 'UserRefresh' } });
    logResult('User Refresh', res, 200, res.timings.duration, 'user');
    
    // User Profile Update (PUT with minimal valid body - caption field)
    res = http.put(`${BASE_URL}/api/user/profile`, JSON.stringify({
      caption: 'Stress test user'
    }), { headers: authHeaders(token), tags: { name: 'UserProfile' } });
    logResult('User Profile (PUT)', res, 200, res.timings.duration, 'user');
    
    // Badges
    res = http.get(`${BASE_URL}/api/badges`, { headers: authHeaders(token), tags: { name: 'Badges' } });
    logResult('Badges', res, 200, res.timings.duration, 'user');
  });

  // ============ PAYMENT ENDPOINTS ============
  group('Payment Endpoints', function() {
    console.log('\n💳 PAYMENT ENDPOINTS');
    console.log('-'.repeat(50));
    
    // Payment Methods
    let res = http.get(`${BASE_URL}/api/payment-methods`, { headers: authHeaders(token), tags: { name: 'PaymentMethods' } });
    logResult('Payment Methods', res, 200, res.timings.duration, 'payment');
    
    // Subscription Packages
    res = http.get(`${BASE_URL}/api/subscription/packages`, { headers: authHeaders(token), tags: { name: 'SubscriptionPackages' } });
    logResult('Subscription Packages', res, 200, res.timings.duration, 'payment');
    
    // Orders
    res = http.get(`${BASE_URL}/api/orders`, { headers: authHeaders(token), tags: { name: 'Orders' } });
    logResult('Orders', res, 200, res.timings.duration, 'payment');
    
    // Vouchers
    res = http.get(`${BASE_URL}/api/vouchers`, { headers: authHeaders(token), tags: { name: 'Vouchers' } });
    logResult('Vouchers', res, 200, res.timings.duration, 'payment');
  });

  // ============ NOTIFICATION ENDPOINTS ============
  group('Notification Endpoints', function() {
    console.log('\n🔔 NOTIFICATION ENDPOINTS');
    console.log('-'.repeat(50));
    
    // Notification History
    let res = http.get(`${BASE_URL}/api/notifications/history`, { headers: authHeaders(token), tags: { name: 'NotificationHistory' } });
    logResult('Notification History', res, 200, res.timings.duration, 'notification');
  });

  // ============ STREAMING ENDPOINTS (M3U8/HLS) ============
  group('Streaming Endpoints', function() {
    console.log('\n📹 STREAMING ENDPOINTS (M3U8/HLS)');
    console.log('-'.repeat(50));
    
    const STREAM_BASE_URL = 'https://stream.dmsplus.id';
    const M3U8_URL = `${STREAM_BASE_URL}/dst-transcode-video/VIDEOS/December-2025/The+New+Beginning/EPS+1+-+Kebumen+-+FINAL+SIAP+TAYANG+OK/adaptive-streaming.m3u8`;
    
    // Headers for streaming requests (some CDNs require User-Agent)
    const streamHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
    };
    
    // Master Playlist
    let res = http.get(M3U8_URL, { headers: streamHeaders, tags: { name: 'M3U8_Master' }, timeout: '10s' });
    const masterPassed = logResult('M3U8 Master Playlist', res, 200, res.timings.duration, 'streaming');
    
    // Validate M3U8 content
    if (masterPassed && res.body) {
      // Create a mock response object for content validation checks
      const isValidM3U8 = res.body.includes('#EXTM3U') || res.body.includes('#EXT-X-');
      const mockRes1 = { status: isValidM3U8 ? 200 : 400, timings: { duration: 0 } };
      logResult('M3U8 Valid Format', mockRes1, 200, 0, 'streaming');
      
      // Check for adaptive streams
      const hasStreams = res.body.includes('#EXT-X-STREAM-INF') || res.body.includes('#EXTINF');
      const mockRes2 = { status: hasStreams ? 200 : 400, timings: { duration: 0 } };
      logResult('M3U8 Has Streams', mockRes2, 200, 0, 'streaming');
      
      // Try to fetch a variant playlist if adaptive
      if (res.body.includes('#EXT-X-STREAM-INF')) {
        const lines = res.body.split('\n');
        let variantUrl = null;
        
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('#EXT-X-STREAM-INF') && i + 1 < lines.length) {
            const urlLine = lines[i + 1].trim();
            if (urlLine && !urlLine.startsWith('#')) {
              if (urlLine.startsWith('http')) {
                variantUrl = urlLine;
              } else {
                const baseDir = M3U8_URL.substring(0, M3U8_URL.lastIndexOf('/') + 1);
                variantUrl = baseDir + urlLine;
              }
              break;
            }
          }
        }
        
        if (variantUrl) {
          const variantRes = http.get(variantUrl, { headers: streamHeaders, tags: { name: 'M3U8_Variant' }, timeout: '10s' });
          logResult('M3U8 Variant Playlist', variantRes, 200, variantRes.timings.duration, 'streaming');
        }
      }
    }
    
    // CDN Health Check - test with actual M3U8 file instead of root (root redirects to dmsplus.id)
    // Skipping CDN root check as it redirects to https://dmsplus.id which times out
    console.log('   ℹ️  CDN root check skipped (redirects to main site)');
  });

  // ============ SUMMARY ============
  const serverErrors = results.endpoints.filter(e => e.isServerError);
  const total = results.passed + results.failed;
  
  console.log('\n' + '='.repeat(70));
  console.log('📊 VALIDATION SUMMARY');
  console.log('='.repeat(70));
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`🔴 Server Errors (5xx): ${serverErrors.length}`);
  console.log(`📈 Total:  ${total}`);
  console.log(`🎯 Success Rate: ${((results.passed / total) * 100).toFixed(1)}%`);
  console.log('-'.repeat(70));
  console.log(`🐢 Slowest: ${results.slowest.name} (${results.slowest.duration.toFixed(0)}ms)`);
  console.log(`🚀 Fastest: ${results.fastest.name} (${results.fastest.duration.toFixed(0)}ms)`);
  console.log('='.repeat(70));
  
  if (serverErrors.length > 0) {
    console.log('\n🚨 SERVER ERRORS DETECTED - These need investigation:');
    serverErrors.forEach(e => {
      console.log(`   🔴 ${e.name}: ${e.status}`);
    });
  }
  
  if (results.failed === 0) {
    console.log('\n🎉 ALL ENDPOINTS VALIDATED - Ready for stress test!');
  } else if (serverErrors.length === 0) {
    console.log('\n⚠️  Some endpoints returned non-2xx but no server errors');
    console.log('Failed endpoints:');
    results.endpoints.filter(e => !e.passed && !e.isServerError).forEach(e => {
      console.log(`   - ${e.name}: ${e.status}`);
    });
  } else {
    console.log('\n❌ FIX SERVER ERRORS before stress test!');
  }
}

export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    [`reports/api-validation-${timestamp}.html`]: generateHTMLReport(data),
    [`reports/api-validation-${timestamp}.json`]: JSON.stringify(data, null, 2),
  };
}
