import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Simple k6 test example
 * This is a minimal test to verify k6 setup and basic endpoint functionality
 */

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3007';

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 10 },   // Stay at 10 users
    { duration: '30s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  // Test health check
  const healthRes = http.get(`${BASE_URL}/health`);
  check(healthRes, {
    'health check is 200': (r) => r.status === 200,
    'health check is healthy': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.status === 'healthy';
      } catch (e) {
        return false;
      }
    },
  });

  sleep(1);

  // Test version endpoint
  const versionRes = http.get(`${BASE_URL}/version`);
  check(versionRes, {
    'version is 200': (r) => r.status === 200,
  });

  sleep(1);
}
