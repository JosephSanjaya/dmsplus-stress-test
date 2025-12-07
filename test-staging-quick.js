import { sleep } from 'k6';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';
import { authScenarios } from './scenarios/auth.js';
import { contentScenarios } from './scenarios/content.js';
import { paymentScenarios } from './scenarios/payment.js';
import { userScenarios } from './scenarios/user.js';
import { notificationScenarios } from './scenarios/notification.js';
import { generateHTMLReport } from './utils/report.js';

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
    http_req_failed: ['rate<0.01'],    // Error rate should be less than 1%
    http_reqs: ['rate>1'],             // Minimum throughput (lowered for 10 VUs)
  },
  discardResponseBodies: true,
};

// Main test function - distributes load across different scenarios
export default function () {
  const rand = Math.random();
  
  // Distribute traffic across different endpoint categories
  if (rand < 0.3) {
    // 30% - Authentication flows
    authScenarios();
  } else if (rand < 0.6) {
    // 30% - Content browsing
    contentScenarios();
  } else if (rand < 0.75) {
    // 15% - User operations
    userScenarios();
  } else if (rand < 0.85) {
    // 10% - Payment operations
    paymentScenarios();
  } else {
    // 15% - Notification operations
    notificationScenarios();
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
