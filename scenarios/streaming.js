import http from 'k6/http';
import { check, sleep } from 'k6';

// Streaming CDN base URL
const STREAM_BASE_URL = 'https://stream.dmsplus.id';

// Sample M3U8 URLs for testing
const M3U8_URLS = [
  `${STREAM_BASE_URL}/dst-transcode-video/VIDEOS/December-2025/The+New+Beginning/EPS+1+-+Kebumen+-+FINAL+SIAP+TAYANG+OK/adaptive-streaming.m3u8`,
];

// Headers for streaming requests (some CDNs require User-Agent)
const STREAM_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': '*/*',
};

/**
 * Streaming scenarios
 * Tests HLS/M3U8 playlist fetching and video segment downloads
 */
export function streamingScenarios() {
  const scenario = Math.random();
  
  if (scenario < 0.6) {
    // 60% - Fetch master playlist
    testMasterPlaylist();
  } else if (scenario < 0.9) {
    // 30% - Simulate video playback (fetch segments)
    testVideoPlayback();
  } else {
    // 10% - Test CDN health
    testCDNHealth();
  }
}

/**
 * Test fetching master M3U8 playlist
 */
function testMasterPlaylist() {
  const url = M3U8_URLS[Math.floor(Math.random() * M3U8_URLS.length)];
  
  const res = http.get(url, {
    headers: STREAM_HEADERS,
    tags: { name: 'M3U8_Master' },
    timeout: '10s',
  });
  
  check(res, {
    'm3u8 master status 200': (r) => r.status === 200,
    'm3u8 is valid playlist': (r) => {
      return r.body && (r.body.includes('#EXTM3U') || r.body.includes('#EXT-X-'));
    },
    'm3u8 has streams': (r) => {
      return r.body && (r.body.includes('#EXT-X-STREAM-INF') || r.body.includes('#EXTINF'));
    },
  });
  
  sleep(0.3);
}

/**
 * Simulate video playback by fetching playlist and some segments
 */
function testVideoPlayback() {
  const masterUrl = M3U8_URLS[Math.floor(Math.random() * M3U8_URLS.length)];
  
  // Step 1: Fetch master playlist
  const masterRes = http.get(masterUrl, {
    headers: STREAM_HEADERS,
    tags: { name: 'M3U8_Master' },
    timeout: '10s',
  });
  
  const masterOk = check(masterRes, {
    'master playlist status 200': (r) => r.status === 200,
  });
  
  if (!masterOk || !masterRes.body) {
    return;
  }
  
  // Step 2: Parse and fetch variant playlist (if adaptive streaming)
  const variantUrls = parseVariantPlaylists(masterRes.body, masterUrl);
  
  if (variantUrls.length > 0) {
    // Pick a random quality variant
    const variantUrl = variantUrls[Math.floor(Math.random() * variantUrls.length)];
    
    const variantRes = http.get(variantUrl, {
      headers: STREAM_HEADERS,
      tags: { name: 'M3U8_Variant' },
      timeout: '10s',
    });
    
    check(variantRes, {
      'variant playlist status 200': (r) => r.status === 200,
    });
    
    // Step 3: Fetch a few segments
    if (variantRes.body) {
      const segmentUrls = parseSegments(variantRes.body, variantUrl);
      
      // Fetch first 2 segments to simulate playback start
      const segmentsToFetch = segmentUrls.slice(0, 2);
      
      for (const segmentUrl of segmentsToFetch) {
        const segmentRes = http.get(segmentUrl, {
          headers: STREAM_HEADERS,
          tags: { name: 'TS_Segment' },
          timeout: '15s',
        });
        
        check(segmentRes, {
          'segment status 200': (r) => r.status === 200,
          'segment has content': (r) => r.body && r.body.length > 0,
        });
        
        sleep(0.1);
      }
    }
  } else {
    // Single playlist (not adaptive), fetch segments directly
    const segmentUrls = parseSegments(masterRes.body, masterUrl);
    
    // Fetch first 2 segments
    const segmentsToFetch = segmentUrls.slice(0, 2);
    
    for (const segmentUrl of segmentsToFetch) {
      const segmentRes = http.get(segmentUrl, {
        headers: STREAM_HEADERS,
        tags: { name: 'TS_Segment' },
        timeout: '15s',
      });
      
      check(segmentRes, {
        'segment status 200': (r) => r.status === 200,
      });
      
      sleep(0.1);
    }
  }
  
  sleep(0.3);
}

/**
 * Test CDN health by checking a known M3U8 file
 * Note: Direct CDN root access may redirect to main site, so we test with actual content
 */
function testCDNHealth() {
  // Test with actual M3U8 file instead of CDN root (which may redirect)
  const url = M3U8_URLS[0];
  
  const res = http.get(url, {
    headers: STREAM_HEADERS,
    tags: { name: 'CDN_Health' },
    timeout: '10s',
  });
  
  check(res, {
    'cdn responded': (r) => r.status !== 0 && r.status !== 0,
    'cdn content available': (r) => r.status === 200,
  });
  
  sleep(0.2);
}

/**
 * Parse variant playlist URLs from master playlist
 */
function parseVariantPlaylists(content, baseUrl) {
  const urls = [];
  const lines = content.split('\n');
  const baseDir = baseUrl.substring(0, baseUrl.lastIndexOf('/') + 1);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Look for variant stream info
    if (line.startsWith('#EXT-X-STREAM-INF')) {
      // Next line should be the URL
      if (i + 1 < lines.length) {
        const urlLine = lines[i + 1].trim();
        if (urlLine && !urlLine.startsWith('#')) {
          if (urlLine.startsWith('http')) {
            urls.push(urlLine);
          } else {
            urls.push(baseDir + urlLine);
          }
        }
      }
    }
  }
  
  return urls;
}

/**
 * Parse segment URLs from playlist
 */
function parseSegments(content, baseUrl) {
  const urls = [];
  const lines = content.split('\n');
  const baseDir = baseUrl.substring(0, baseUrl.lastIndexOf('/') + 1);
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip comments and empty lines
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    
    // This should be a segment URL
    if (trimmed.endsWith('.ts') || trimmed.endsWith('.m4s') || trimmed.includes('.ts?') || trimmed.includes('.m4s?')) {
      if (trimmed.startsWith('http')) {
        urls.push(trimmed);
      } else {
        urls.push(baseDir + trimmed);
      }
    }
  }
  
  return urls;
}

/**
 * Export individual test functions for direct use
 */
export { testMasterPlaylist, testVideoPlayback, testCDNHealth };
