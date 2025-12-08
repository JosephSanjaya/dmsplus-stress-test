import { authScenarios } from './scenarios/auth.js';
import { getAuthToken } from './utils/auth.js';

export const options = {
  vus: 1,
  duration: '10s',
};

export default function() {
  // Test auth
  const token = getAuthToken();
  console.log(`Got token: ${token ? 'YES' : 'NO'}`);
  
  if (token) {
    console.log(`Token preview: ${token.substring(0, 50)}...`);
  }
}
