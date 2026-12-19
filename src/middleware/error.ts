import express from 'express';
import createError from 'http-errors';
import * as utils from '~/utils';

/**
 * Registers error handling middleware on the Express application.
 *
 * Catches unmatched routes as 404 errors and delegates all errors to a custom hook
 * (`hook_handle_error` in `config/config.js`) if configured, or responds with the
 * appropriate HTTP status code.
 *
 * This middleware must be mounted last (after all routes) to function correctly.
 *
 * @param {express.Express} app Express application instance.
 * @returns {Promise<void>}
 * @example
 * ```js
 * // Custom error handling in config/config.js
 * export default {
 *   hook_handle_error: (error, req, res, next) => {
 *     if (error.status === 404)
 *       res.render('error/404');
 *     else
 *       res.render('error/500');
 *   }
 * };
 * ```
 */
export default async function errorHandler(app: express.Express): Promise<void> {
  // Load basic configuration
  const appConfig = await utils.loadAppConfig();

  // Catch all unhandled routes as 404 errors
  app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    next(createError(404));
  });

  // Global error handler (must be defined last)
  app.use(async (error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (appConfig.hook_handle_error) {
      try {
        // Delegate error handling to custom hook function (sync or async)
        await appConfig.hook_handle_error(error, req, res, next);
        return;
      } catch (hookError) {
        // The hook itself failed, which is a server error whatever the original
        // error was: log both and answer 500
        console.error(error);
        console.error(hookError);
        // Once the response has started, a status can no longer be sent.
        // Express's own handler then closes the connection.
        if (res.headersSent)
          return next(hookError);
        res.status(500).end();
        return;
      }
    }

    // Log error to console
    console.error(error);

    // Once the response has started, a status can no longer be sent.
    // Express's own handler then closes the connection.
    if (res.headersSent)
      return next(error);

    // Send HTTP status code (404, 500, etc.) without body
    res.status(error.status||500).end();
  });
}
