import express from 'express'
import globals from '~/middleware/globals';
import env from '~/middleware/env';
import views from '~/middleware/views';
import parser from '~/middleware/parser';
import cors from '~/middleware/cors';
import locals from '~/middleware/locals';
import auth from '~/middleware/auth';
import router from '~/middleware/router';
import loadModels from '~/database/loadModels';
import errorHandler from '~/middleware/error';

/**
 * Mount Express Sweet extensions on your Express application.
 * Initializes all middleware components in a specific order to ensure proper functionality.
 *
 * **Initialization Order:**
 * 1. Global variables
 * 2. Environment variables (.env) and the `hook_after_env_load` hook
 * 3. Database models
 * 4. HTTP middleware (body parsing, cookies, static files)
 * 5. View engine (Handlebars)
 * 6. CORS configuration
 * 7. Local variables
 * 8. Authentication (Passport.js)
 * 9. URL routing
 * 10. Error handler
 *
 * @param {express.Express} app Express application instance
 * @returns {Promise<void>}
 * @example
 * ```js
 * // Basic usage
 * import express from 'express';
 * import * as expx from 'express-sweet';
 *
 * const app = express();
 * await expx.mount(app);
 *
 * app.listen(3000, () => {
 *   console.log('Server running on port 3000');
 * });
 * ```
 * @example
 * ```js
 * // With custom middleware
 * import express from 'express';
 * import * as expx from 'express-sweet';
 *
 * const app = express();
 *
 * // Add custom routes before mounting. mount() ends with the 404 and error
 * // handlers, so routes added after it are never reached.
 * app.get('/custom', (req, res) => {
 *   res.send('Custom route');
 * });
 *
 * // Mount Express Sweet
 * await expx.mount(app);
 *
 * app.listen(3000);
 * ```
 */
export default async function mount(app: express.Express): Promise<void> {
  // Set global variables
  globals();

  // Load environment variables from .env file
  await env();

  // Initialize database models and associations
  await loadModels();

  // Set up HTTP middleware (body parsing, cookies, static files, logging)
  await parser(app);

  // Configure Handlebars template engine
  await views(app);

  // Enable CORS if configured
  await cors(app);

  // Set local variables available in views
  await locals(app);

  // Set up user authentication with Passport.js
  await auth(app);

  // Configure file-based routing
  await router(app);

  // Set up error handling middleware (must be last)
  await errorHandler(app);
}