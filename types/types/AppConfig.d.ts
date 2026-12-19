import express from 'express';
/**
 * Express Sweet application configuration interface.
 * Defines configuration options for environment, CORS, routing, error handling, and more.
 * @example
 * ```js
 * // config/config.js
 * export default {
 *   env_path: '.env',
 *   cors_enabled: true,
 *   max_body_size: '100kb',
 *   router_dir: 'routes',
 *   default_router: '/blog',
 *   rewrite_base_url: baseUrl => `${baseUrl}/admin`,
 *   is_ajax: req => /^\/api/.test(req.path),
 *   hook_after_env_load: () => {
 *     if (process.env.DB_PASSWORD_B64)
 *       process.env.DB_PASSWORD = Buffer.from(process.env.DB_PASSWORD_B64, 'base64').toString();
 *   },
 *   hook_handle_error: (error, req, res, next) => {
 *     if (error.status === 404) res.render('error/404');
 *     else res.render('error/500');
 *   }
 * };
 * ```
 */
export default interface AppConfig {
    /**
     * Environment variable file (.env) path, defaults to none (undefined).
     * @type {string}
     */
    env_path?: string;
    /**
     * CORS permission, defaults to disabled (false).
     * @type {boolean}
     */
    cors_enabled?: boolean;
    /**
     * Origins that may read responses to requests sent with cookies, defaults to none (false).
     * Sends `Access-Control-Allow-Credentials: true` to the matching origins, which also covers
     * HTTP authentication and TLS client certificates. Only used when `cors_enabled` is true.
     * This is not CSRF protection: simple cross-origin requests are still sent with cookies.
     * - `false`: no origin.
     * - An array of origin strings and regular expressions: the origins that match an entry.
     * - A function `(origin) => boolean`, sync or async: the origins it returns true for.
     * - `true`: every origin. Any website can then read responses with the user's session, so prefer a list.
     * @type {boolean|(string|RegExp)[]|((origin: string) => boolean|Promise<boolean>)}
     * @example
     * ```js
     * cors_allow_cookies: ['https://app.example.com', /^https:\/\/[a-z]+\.example\.com$/]
     * ```
     */
    cors_allow_cookies?: boolean | (string | RegExp)[] | ((origin: string) => boolean | Promise<boolean>);
    /**
     * Maximum body size you can request, defaults to `100kb`.
     * @type {string|number}
     */
    max_body_size?: string | number;
    /**
     * Absolute path to the router directory, defaults to `<application root directory>/routes`.
     * @type {string}
     */
    router_dir?: string;
    /**
     * The endpoint to run when the root URL is requested, defaults to none (undefined).
     * @type {string}
     */
    default_router?: string;
    /**
     * Hook to transform the auto-detected base URL (`res.locals.baseUrl`).
     * Receives `undefined` if URL construction fails (e.g., invalid Host header).
     * @type {(baseUrl: string | undefined) => string | undefined}
     * @example
     * ```js
     * rewrite_base_url: baseUrl => {
     *   if (!baseUrl) return 'http://localhost:3000'; // Fallback for undefined
     *   return `${baseUrl}/admin`;
     * }
     * ```
     */
    rewrite_base_url?: (baseUrl: string | undefined) => string | undefined;
    /**
     * Determines whether a request should be treated as an AJAX/API request.
     * Defaults to checking `req.xhr` (X-Requested-With: XMLHttpRequest).
     * Override this to customize AJAX detection (e.g., by URL prefix).
     * @type {(req: express.Request) => boolean}
     * @example
     * ```js
     * is_ajax: req => /^\/api/.test(req.path)
     * ```
     */
    is_ajax?: (req: express.Request) => boolean;
    /**
     * Hook executed right after environment variables are loaded and before database
     * models are initialized. Runs once per process, even when `env_path` is unset.
     * Use it to decrypt secrets, fetch values from a secret manager, or validate
     * required variables before the database connection is established.
     * @type {() => Promise<void>|void}
     * @example
     * ```js
     * hook_after_env_load: () => {
     *   if (process.env.DB_PASSWORD_B64)
     *     process.env.DB_PASSWORD = Buffer.from(process.env.DB_PASSWORD_B64, 'base64').toString();
     * }
     * ```
     */
    hook_after_env_load?: () => Promise<void> | void;
    /**
     * Custom error handler hook. Overrides the default behavior of responding with
     * `res.status(error.status || 500).end()`.
     * @type {(error: any, req: express.Request, res: express.Response, next: express.NextFunction) => void}
     * @example
     * ```js
     * hook_handle_error: (error, req, res, next) => {
     *   if (error.status === 404)
     *     res.render('error/404');
     *   else
     *     res.render('error/500');
     * }
     * ```
     */
    hook_handle_error?: (error: any, req: express.Request, res: express.Response, next: express.NextFunction) => void;
}
