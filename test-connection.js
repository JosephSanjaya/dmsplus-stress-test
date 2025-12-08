import http from 'k6/http';

// Get configuration from environment or use defaults
const BASE_URL = __ENV.BASE_URL || 'https://server.dmsplus.info';
const TEST_EMAIL = __ENV.TEST_EMAIL || 'last.outsider103@gmail.com';
const TEST_PASSWORD = __ENV.TEST_PASSWORD || 'Aa1234567';

export default function() {
  console.log('='.repeat(80));
  console.log('CONNECTION DIAGNOSTIC TEST');
  console.log('='.repeat(80));
  console.log(`BASE_URL: ${BASE_URL}`);
  console.log(`TEST_EMAIL: ${TEST_EMAIL}`);
  console.log(`TEST_PASSWORD: ${TEST_PASSWORD}`);
  console.log('');
  
  // Test 1: Health check
  console.log('Test 1: Health Check');
  console.log('-'.repeat(80));
  const healthUrl = `${BASE_URL}/health`;
  console.log(`Requesting: ${healthUrl}`);
  
  const healthRes = http.get(healthUrl);
  console.log(`Status: ${healthRes.status}`);
  console.log(`Body: ${healthRes.body}`);
  
  if (healthRes.error) {
    console.error(`ERROR: ${healthRes.error}`);
    console.error(`Error Code: ${healthRes.error_code}`);
  }
  console.log('');
  
  // Test 2: Login attempt
  console.log('Test 2: Login Attempt');
  console.log('-'.repeat(80));
  const loginUrl = `${BASE_URL}/api/login`;
  console.log(`Requesting: ${loginUrl}`);
  
  const payload = JSON.stringify({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  });
  console.log(`Payload: ${payload}`);
  
  const loginRes = http.post(loginUrl, payload, {
    headers: { 'Content-Type': 'application/json' },
  });
  
  console.log(`Status: ${loginRes.status}`);
  console.log(`Body: ${loginRes.body}`);
  
  if (loginRes.error) {
    console.error(`ERROR: ${loginRes.error}`);
    console.error(`Error Code: ${loginRes.error_code}`);
  }
  
  // Try to parse response
  try {
    const body = JSON.parse(loginRes.body);
    console.log(`Parsed Response:`);
    console.log(`  - success: ${body.success}`);
    console.log(`  - message: ${body.message}`);
    if (body.data) {
      console.log(`  - has token: ${!!body.data.token}`);
      if (body.data.token) {
        console.log(`  - token preview: ${body.data.token.substring(0, 20)}...`);
      }
    }
  } catch (e) {
    console.error(`Failed to parse response: ${e.message}`);
  }
  
  console.log('');
  console.log('='.repeat(80));
  console.log('DIAGNOSTIC TEST COMPLETE');
  console.log('='.repeat(80));
}

export const options = {
  vus: 1,
  iterations: 1,
};
