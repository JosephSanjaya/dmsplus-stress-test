import http from 'k6/http';
import { check, sleep } from 'k6';
import { ENDPOINTS } from '../config/config.js';

/**
 * Public endpoint scenarios
 * Tests health check, version, settings, and deeplink endpoints
 */
export function publicScenarios() {
  const scenario = Math.random();
  
  if (scenario < 0.4) {
    // 40% - Health check
    testHealthCheck();
  } else if (scenario < 0.6) {
    // 20% - Version check
    testVersion();
  } else if (scenario < 0.8) {
    // 20% - Settings
    testSettings();
  } else {
    // 20% - Deeplinks
    testDeeplinks();
  }
}

/**
 * Test health check endpoint
 */
function testHealthCheck() {
  const res = http.get(ENDPOINTS.health, { 
    tags: { name: 'HealthCheck' },
  });
  
  check(res, {
    'health check status 200': (r) => r.status === 200,
    'health check is healthy': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.status === 'healthy';
      } catch (e) {
        return false;
      }
    },
  });
  
  sleep(0.2);
}

/**
 * Test version endpoint
 */
function testVersion() {
  const res = http.get(ENDPOINTS.version, { 
    tags: { name: 'Version' },
  });
  
  check(res, {
    'version status 200': (r) => r.status === 200,
  });
  
  sleep(0.2);
}

/**
 * Test settings endpoint
 */
function testSettings() {
  const settingKeys = ['app_version', 'maintenance_mode', 'feature_flags'];
  const key = settingKeys[Math.floor(Math.random() * settingKeys.length)];
  
  const res = http.get(ENDPOINTS.settings(key), { 
    tags: { name: 'Settings' },
  });
  
  check(res, {
    'settings responded': (r) => r.status !== 0,
  });
  
  sleep(0.2);
}

/**
 * Test deeplink endpoints
 */
function testDeeplinks() {
  // Use valid video IDs from staging
  const validVideoIds = [656, 724, 727, 633, 126, 643, 701, 680, 690, 757];
  const videoId = validVideoIds[Math.floor(Math.random() * validVideoIds.length)];
  
  const deeplinkTypes = [
    { url: ENDPOINTS.deeplinkVideo(videoId), name: 'DeeplinkVideo' },
    { url: ENDPOINTS.deeplinkShort(1), name: 'DeeplinkShort' },
    { url: ENDPOINTS.deeplinkPodcast(1), name: 'DeeplinkPodcast' },
    { url: ENDPOINTS.deeplinkNews(1), name: 'DeeplinkNews' },
    { url: ENDPOINTS.deeplinkPlaylist(40), name: 'DeeplinkPlaylist' },
  ];
  
  const deeplink = deeplinkTypes[Math.floor(Math.random() * deeplinkTypes.length)];
  
  const res = http.get(deeplink.url, { 
    tags: { name: deeplink.name },
  });
  
  check(res, {
    'deeplink responded': (r) => r.status !== 0,
  });
  
  sleep(0.2);
}
