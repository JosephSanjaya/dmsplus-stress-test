import { sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';
import { authScenarios } from './scenarios/auth.js';
import { contentScenarios } from './scenarios/content.js';
import { paymentScenarios } from './scenarios/payment.js';
import { userScenarios } from './scenarios/user.js';
import { notificationScenarios } from './scenarios/notification.js';
import { streamingScenarios } from './scenarios/streaming.js';
import { generateHTMLReport } from './utils/report.js';

// Custom metrics for better reporting
export const authResponseTime = new Trend('auth_response_time', true);
export const contentResponseTime = new Trend('content_response_time', true);
export const streamingResponseTime = new Trend('streaming_response_time', true);
export const userResponseTime = new Trend('user_response_time', true);
export const paymentResponseTime = new Trend('payment_response_time', true);
export const notificationResponseTime = new Trend('notification_response_time', true);
export const scenarioCounter = new Counter('scenario_executions');
export const scenarioErrorRate = new Rate('scenario_error_rate');

// Capacity Zone Metrics - Track system health under load
export const capacityZoneEasy = new Rate('capacity_zone_easy');       // Green: Error < 1%, P95 < 300ms
export const capacityZoneWarning = new Rate('capacity_zone_warning'); // Yellow: Error 1-5%, P95 300-800ms
export const capacityZoneDanger = new Rate('capacity_zone_danger');   // Red: Error > 5%, P95 > 800ms
export const maxSustainableCCU = new Counter('max_sustainable_ccu');  // Track highest CCU in Easy zone

// Quick staging test configuration - 10 VUs only
const PEAK_VUS = 10;
const RAMP_DURATION = '30s';
const PEAK_DURATION = '2m';
const RAMP_DOWN_DURATION = '30s';

// Test options with quick ramping scenario
export const options = {
  scenarios: {
    quick_staging_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: RAMP_DURATION, target: PEAK_VUS },      // Ramp up to 10 VUs
        { duration: PEAK_DURATION, target: PEAK_VUS },      // Maintain 10 VUs
        { duration: RAMP_DOWN_DURATION, target: 0 },        // Ramp down
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95th percentile should be below 500ms
    http_req_failed: ['rate<0.05'],    // Error rate should be less than 5% (relaxed for streaming)
    http_reqs: ['rate>1'],             // Minimum throughput (lowered for 10 VUs)
    auth_response_time: ['p(95)<2000'],
    content_response_time: ['p(95)<1000'],
    streaming_response_time: ['p(95)<5000'],  // Streaming can be slower
  },
  // Don't discard response bodies - we need them for token extraction and validation
  discardResponseBodies: false,
};

// Helper to evaluate and track capacity zone based on current metrics
function trackCapacityZone(responseTime, hadError) {
  // Determine capacity zone based on response time and error status
  // Easy Zone: Fast responses, no errors (Green - System healthy)
  // Warning Zone: Slower responses or occasional errors (Yellow - System stressed)
  // Danger Zone: Slow responses and/or frequent errors (Red - System overloaded)
  
  const isEasyZone = !hadError && responseTime < 300;
  const isWarningZone = (!hadError && responseTime >= 300 && responseTime < 800) || 
                        (hadError && responseTime < 800);
  const isDangerZone = responseTime >= 800 || hadError;
  
  if (isEasyZone) {
    capacityZoneEasy.add(1);
    capacityZoneWarning.add(0);
    capacityZoneDanger.add(0);
  } else if (isWarningZone) {
    capacityZoneEasy.add(0);
    capacityZoneWarning.add(1);
    capacityZoneDanger.add(0);
  } else if (isDangerZone) {
    capacityZoneEasy.add(0);
    capacityZoneWarning.add(0);
    capacityZoneDanger.add(1);
  }
}

// Helper to track scenario execution time and capacity zone
function trackScenario(scenarioFn, metricTrend, scenarioName) {
  const start = Date.now();
  let hadError = false;
  
  try {
    scenarioFn();
    scenarioCounter.add(1, { scenario: scenarioName });
    scenarioErrorRate.add(0);
  } catch (e) {
    console.error(`[${scenarioName}] Error: ${e.message}`);
    scenarioErrorRate.add(1);
    hadError = true;
  }
  
  const duration = Date.now() - start;
  metricTrend.add(duration);
  
  // Track capacity zone based on response time and error status
  trackCapacityZone(duration, hadError);
}

// Main test function - distributes load across different scenarios
export default function () {
  const rand = Math.random();
  
  // Distribute traffic across different endpoint categories
  if (rand < 0.20) {
    // 20% - Authentication flows
    trackScenario(authScenarios, authResponseTime, 'auth');
  } else if (rand < 0.40) {
    // 20% - Content browsing (API)
    trackScenario(contentScenarios, contentResponseTime, 'content');
  } else if (rand < 0.70) {
    // 30% - Video streaming (M3U8/HLS) - highest traffic for media platform
    trackScenario(streamingScenarios, streamingResponseTime, 'streaming');
  } else if (rand < 0.80) {
    // 10% - User operations
    trackScenario(userScenarios, userResponseTime, 'user');
  } else if (rand < 0.90) {
    // 10% - Payment operations
    trackScenario(paymentScenarios, paymentResponseTime, 'payment');
  } else {
    // 10% - Notification operations
    trackScenario(notificationScenarios, notificationResponseTime, 'notification');
  }
  
  sleep(1);
}

// Generate comprehensive HTML report with charts
export function handleSummary(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }), // Console output
    [`reports/staging-quick-${timestamp}.html`]: generateHTMLReport(data),   // HTML report with charts
    [`reports/staging-quick-${timestamp}.json`]: JSON.stringify(data, null, 2), // Raw JSON data
  };
}
