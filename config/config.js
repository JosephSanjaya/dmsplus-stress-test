// Configuration from environment variables
export const BASE_URL = __ENV.BASE_URL || 'https://server.dmsplus.info';

// Test user credentials for staging environment
export const TEST_USERS = {
  email: __ENV.TEST_EMAIL || 'last.outsider103@gmail.com',
  password: __ENV.TEST_PASSWORD || 'Aa1234567',
  phone: __ENV.TEST_PHONE || '+628123456789',
};

// Valid video IDs from staging environment (user's purchased videos)
export const VALID_VIDEO_IDS = [656, 724, 727, 633, 126, 643, 701, 680, 690, 757, 726, 712, 738, 667];

// Streaming CDN configuration
export const STREAM_BASE_URL = 'https://stream.dmsplus.id';

// Sample M3U8 URLs for streaming tests
export const M3U8_URLS = [
  `${STREAM_BASE_URL}/dst-transcode-video/VIDEOS/December-2025/The+New+Beginning/EPS+1+-+Kebumen+-+FINAL+SIAP+TAYANG+OK/adaptive-streaming.m3u8`,
];

// API endpoints configuration
export const ENDPOINTS = {
  // Public endpoints
  health: `${BASE_URL}/health`,
  version: `${BASE_URL}/version`,
  
  // Auth endpoints
  login: `${BASE_URL}/api/login`,
  register: `${BASE_URL}/api/register`,
  verifyOtp: `${BASE_URL}/api/verify-otp`,
  resendOtp: `${BASE_URL}/api/resend-otp`,
  forgotPassword: `${BASE_URL}/api/forgot-password`,
  resetPassword: `${BASE_URL}/api/reset-password`,
  socialLogin: `${BASE_URL}/api/auth/social`,
  
  // Content endpoints
  banners: `${BASE_URL}/api/banners`,
  bannersAll: `${BASE_URL}/api/banners/all`,
  bannersPopup: `${BASE_URL}/api/banners/popup`,
  shortVideos: `${BASE_URL}/api/shortvideos`,
  shortVideosAll: `${BASE_URL}/api/shortvideos/all`,
  homeSections: `${BASE_URL}/api/home/sections`,
  search: `${BASE_URL}/api/search`,
  
  // Feed and playlist endpoints
  feed: (feedId) => `${BASE_URL}/api/feed/${feedId}`,
  playlist: (playlistId) => `${BASE_URL}/api/playlists/${playlistId}`,
  video: (videoId) => `${BASE_URL}/api/video/${videoId}`,
  videoAds: (videoId) => `${BASE_URL}/api/video/${videoId}/ads`,
  article: (articleId) => `${BASE_URL}/api/article/${articleId}`,
  
  // Payment endpoints
  paymentMethods: `${BASE_URL}/api/payment-methods`,
  createPayment: `${BASE_URL}/api/payment/create`,
  createQRIS: `${BASE_URL}/api/payment/qris/create`,
  subscriptionPackages: `${BASE_URL}/api/subscription/packages`,
  orders: `${BASE_URL}/api/orders`,
  ordersPending: `${BASE_URL}/api/orders/pending`,
  
  // Video purchase endpoints
  specialVideos: `${BASE_URL}/api/videos/special-buy-rent`,
  specialVideo: (videoId) => `${BASE_URL}/api/videos/special-buy-rent/${videoId}`,
  buyVideo: `${BASE_URL}/api/videos/buy`,
  rentVideo: `${BASE_URL}/api/videos/rent`,
  trackPlay: `${BASE_URL}/api/videos/track-play`,
  incrementView: `${BASE_URL}/api/content/view`,
  
  // User endpoints
  userRefresh: `${BASE_URL}/api/user/refresh`,
  userProfile: `${BASE_URL}/api/user/profile`,
  changePassword: `${BASE_URL}/api/user/change-password`,
  badges: `${BASE_URL}/api/badges`,
  
  // Notification endpoints
  registerToken: `${BASE_URL}/api/notifications/register-token`,
  notificationHistory: `${BASE_URL}/api/notifications/history`,
  markRead: (notificationId) => `${BASE_URL}/api/notifications/${notificationId}/read`,
  markAllRead: `${BASE_URL}/api/notifications/mark-all-read`,
  trackClick: `${BASE_URL}/api/notifications/track-click`,
  
  // Voucher and merchandise
  vouchers: `${BASE_URL}/api/vouchers`,
  validateVoucher: `${BASE_URL}/api/vouchers/validate`,
  merchandise: `${BASE_URL}/api/merchandise`,
  
  // Ad configuration
  adsConfig: `${BASE_URL}/api/ads/config`,
  
  // Settings
  settings: (key) => `${BASE_URL}/api/settings/${key}`,
  
  // Deeplink endpoints (public)
  deeplinkVideo: (videoId) => `${BASE_URL}/app/videos/${videoId}`,
  deeplinkShort: (shortId) => `${BASE_URL}/app/shorts/${shortId}`,
  deeplinkPodcast: (podcastId) => `${BASE_URL}/app/podcasts/${podcastId}`,
  deeplinkNews: (newsId) => `${BASE_URL}/app/news/${newsId}`,
  deeplinkPlaylist: (playlistId) => `${BASE_URL}/playlist/${playlistId}`,
  deeplinkMerchandise: (merchId) => `${BASE_URL}/merchandise/${merchId}`,
};

// Common headers
export const HEADERS = {
  'Content-Type': 'application/json',
};

// Helper to create auth headers
export function authHeaders(token) {
  return {
    ...HEADERS,
    'Authorization': `Bearer ${token}`,
  };
}
