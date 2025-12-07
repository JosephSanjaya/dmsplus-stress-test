import { sleep } from 'k6';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';
import { authScenarios } from './scenarios/auth.js';
import { contentScenarios } from './scenarios/content.js';
import { paymentScenarios } from './scenarios/payment.js';
import { userScenarios } from './scenarios/user.js';
import { notificationScenarios } from './scenarios/notification.js';
import { generateHTMLReport } from './utils/report.js';

// Configuration from environment variables
const PEAK_VUS = parseInt(__ENV.PEAK_VUS || '100000');
const RAMP_DURATION = __ENV.RAMP_DURATION || '10m';
const PEAK_DURATION = __ENV.PEAK_DURATION || '30m';
const RAMP_DOWN_DURATION = __ENV.RAMP_DOWN_DURATION || '5m';

// Test options with thresholds and ramping scenario
export const options = {
  scenarios: {
    stress_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: RAMP_DURATION, target: PEAK_VUS }, // Ramp up to peak
        { duration: PEAK_DURATION, target: PEAK_VUS },  // Maintain peak load
        { duration: RAMP_DOWN_DURATION, target: 0 },    // Ramp down
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95th percentile should be below 500ms
    http_req_failed: ['rate<0.01'],   // Error rate should be less than 1%
    http_reqs: ['rate>100'],          // Minimum throughput
  },
  discardResponseBodies: true, // Save memory during high load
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
    [`reports/summary-${timestamp}.html`]: generateHTMLReport(data),   // HTML report with charts
    [`reports/summary-${timestamp}.json`]: JSON.stringify(data, null, 2), // Raw JSON data
  };
}
