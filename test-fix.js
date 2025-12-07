// Quick test to verify the circular dependency is fixed
import { BASE_URL, ENDPOINTS } from './config/config.js';

console.log('BASE_URL:', BASE_URL);
console.log('Health endpoint:', ENDPOINTS.health);
console.log('✅ Configuration loaded successfully!');

export default function() {
  console.log('Test function executed');
}
