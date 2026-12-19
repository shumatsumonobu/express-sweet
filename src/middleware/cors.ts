import express from 'express';
import * as utils from '~/utils';
import AppConfig from '~/types/AppConfig';

/**
 * Enables Cross-Origin Resource Sharing (CORS) on the Express application.
 *
 * When enabled via `cors_enabled: true` in `config/config.js`, this middleware sets
 * the appropriate CORS headers on all responses and handles preflight `OPTIONS` requests.
 * The `Access-Control-Allow-Origin` header is dynamically set to the request's origin.
 * Cookies are allowed only for the origins listed in `cors_allow_cookies`.
 *
 * @param {express.Express} app Express application instance.
 * @returns {Promise<void>}
 * @example
 * ```js
 * // Enable CORS in config/config.js
 * export default {
 *   cors_enabled: true,
 *   cors_allow_cookies: ['https://app.example.com']
 * };
 * ```
 */
export default async function cors(app: express.Express): Promise<void> {
  // Load basic configuration
  const appConfig = await utils.loadAppConfig();

  // Skip CORS setup if disabled
  if (!appConfig.cors_enabled) {
    return;
  }

  // Apply CORS headers to all responses
  app.use(async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // The CORS headers depend on the Origin header, so caches must key on it.
    res.vary('Origin');

    // Allow requests from the origin that made the request. Requests without an
    // Origin header (same-origin or server-to-server) get no Allow-Origin header.
    const origin = req.headers.origin;
    if (origin)
      res.header('Access-Control-Allow-Origin', origin);

    // Specify allowed request headers
    res.header('Access-Control-Allow-Headers', [
      'X-Requested-With',        // XMLHttpRequest identification
      'X-HTTP-Method-Override',  // HTTP method override for legacy clients
      'Content-Type',            // Request body content type
      'Accept',                  // Acceptable response content types
      'Authorization',           // Bearer tokens, API keys, and other auth credentials
      'Cache-Control',           // Cache directives
      'If-None-Match',           // ETag validation for conditional requests
      'If-Modified-Since',       // Last-Modified validation for conditional requests
      'Range',                   // Partial content requests for resumable downloads
      'X-CSRF-Token',            // CSRF protection token
    ].join(', '));

    // Specify allowed HTTP methods
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');

    // Allow cookies only for the origins permitted by cors_allow_cookies
    if (origin && await allowsCookies(appConfig.cors_allow_cookies, origin))
      res.header('Access-Control-Allow-Credentials', 'true');

    // Handle preflight OPTIONS requests immediately
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    next();
  });
}

/**
 * Returns whether the cors_allow_cookies setting permits cookies from the origin.
 * @param {AppConfig['cors_allow_cookies']} setting The cors_allow_cookies value.
 * @param {string} origin The request's Origin header.
 * @returns {Promise<boolean>}
 */
async function allowsCookies(setting: AppConfig['cors_allow_cookies'], origin: string): Promise<boolean> {
  if (setting === true)
    return true;
  if (typeof setting === 'function')
    return (await setting(origin)) === true;
  if (Array.isArray(setting))
    return setting.some(entry => {
      if (typeof entry === 'string')
        return entry === origin;
      if (entry instanceof RegExp) {
        // A RegExp with the g or y flag keeps its position between calls; start from the beginning.
        entry.lastIndex = 0;
        return entry.test(origin);
      }
      return false;
    });
  return false;
}
