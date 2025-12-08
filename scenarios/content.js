import http from 'k6/http';
import { check, sleep } from 'k6';
import { ENDPOINTS, authHeaders } from '../config/config.js';
import { getAuthToken } from '../utils/auth.js';

/**
 * Content browsing scenarios
 * Tests banners, videos, playlists, search, and feed endpoints
 */
export function contentScenarios() {
  const token = getAuthToken();
  if (!token) return;
  
  const scenario = Math.random();
  
  if (scenario < 0.25) {
    // 25% - Browse home sections
    testHomeSections(token);
  } else if (scenario < 0.45) {
    // 20% - Browse banners
    testBanners(token);
  } else if (scenario < 0.65) {
    // 20% - Browse short videos
    testShortVideos(token);
  } else if (scenario < 0.80) {
    // 15% - Search content
    testSearch(token);
  } else if (scenario < 0.90) {
    // 10% - View video details
    testVideoDetails(token);
  } else {
    // 10% - Browse special videos
    testSpecialVideos(token);
  }
}

/**
 * Test home sections endpoint
 */
function testHomeSections(token) {
  const res = http.get(ENDPOINTS.homeSections, { 
    headers: authHeaders(token),
    tags: { name: 'HomeSections' },
  });
  
  check(res, {
    'home sections status 200': (r) => r.status === 200,
    'home sections has data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.success && body.data;
      } catch (e) {
        return false;
      }
    },
  });
  
  sleep(0.3);
}

/**
 * Test banners endpoints
 */
function testBanners(token) {
  const endpoints = [
    { url: ENDPOINTS.banners, name: 'Banners' },
    { url: ENDPOINTS.bannersAll, name: 'BannersAll' },
    { url: ENDPOINTS.bannersPopup, name: 'BannersPopup' },
  ];
  
  const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
  
  const res = http.get(endpoint.url, { 
    headers: authHeaders(token),
    tags: { name: endpoint.name },
  });
  
  check(res, {
    'banners status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test short videos endpoints
 */
function testShortVideos(token) {
  const endpoint = Math.random() < 0.5 ? ENDPOINTS.shortVideos : ENDPOINTS.shortVideosAll;
  
  const res = http.get(endpoint, { 
    headers: authHeaders(token),
    tags: { name: 'ShortVideos' },
  });
  
  check(res, {
    'short videos status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test search functionality
 */
function testSearch(token) {
  const searchTerms = ['news', 'video', 'podcast', 'music', 'drama'];
  const term = searchTerms[Math.floor(Math.random() * searchTerms.length)];
  
  const res = http.get(`${ENDPOINTS.search}?q=${term}`, { 
    headers: authHeaders(token),
    tags: { name: 'Search' },
  });
  
  check(res, {
    'search status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test video details endpoint
 */
function testVideoDetails(token) {
  // Use valid video IDs from staging environment
  const validVideoIds = [656, 724, 727, 633, 126, 643, 701, 680, 690, 757, 726, 712, 738, 667];
  const videoId = validVideoIds[Math.floor(Math.random() * validVideoIds.length)];
  
  const res = http.get(ENDPOINTS.video(videoId), { 
    headers: authHeaders(token),
    tags: { name: 'VideoDetails' },
  });
  
  check(res, {
    'video details status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test special buy/rent videos
 */
function testSpecialVideos(token) {
  const res = http.get(ENDPOINTS.specialVideos, { 
    headers: authHeaders(token),
    tags: { name: 'SpecialVideos' },
  });
  
  check(res, {
    'special videos status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test feed endpoint
 */
export function testFeed(token, feedId = 'latest') {
  const res = http.get(ENDPOINTS.feed(feedId), { 
    headers: authHeaders(token),
    tags: { name: 'Feed' },
  });
  
  check(res, {
    'feed status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}

/**
 * Test playlist endpoint
 */
export function testPlaylist(token, playlistId = 1) {
  const res = http.get(ENDPOINTS.playlist(playlistId), { 
    headers: authHeaders(token),
    tags: { name: 'Playlist' },
  });
  
  check(res, {
    'playlist responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test article endpoint
 */
export function testArticle(token, articleId = 1) {
  const res = http.get(ENDPOINTS.article(articleId), { 
    headers: authHeaders(token),
    tags: { name: 'Article' },
  });
  
  check(res, {
    'article responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test video ads endpoint
 */
export function testVideoAds(token, videoId = 1) {
  const res = http.get(ENDPOINTS.videoAds(videoId), { 
    headers: authHeaders(token),
    tags: { name: 'VideoAds' },
  });
  
  check(res, {
    'video ads responded': (r) => r.status !== 0,
  });
  
  sleep(0.3);
}

/**
 * Test ad configuration (public endpoint)
 */
export function testAdsConfig() {
  const res = http.get(ENDPOINTS.adsConfig, { 
    tags: { name: 'AdsConfig' },
  });
  
  check(res, {
    'ads config status 200': (r) => r.status === 200,
  });
  
  sleep(0.3);
}
