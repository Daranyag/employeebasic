/**
 * Client Configuration
 * Detects origin automatically so it works seamlessly on localhost and on Render in production.
 */
const CONFIG = {
  // Same-origin API root ensures zero CORS issues on production Render service
  API_BASE_URL: window.location.origin + '/api',
  TOKEN_KEY: 'ems_jwt_token',
  USER_KEY: 'ems_current_user',
};

// Freeze config object to prevent accidental overwrites
Object.freeze(CONFIG);
