# Changelog

Every release that matters, documented here.

## [6.0.0] - 2026-12-19

### Breaking Changes

- **Node.js 26.14 or later is required** — `engines` is now `>=26.14.0`, up from `>=18.0.0`. express-handlebars 10 requires 26.14. Node.js 18 to 24 are no longer tested. The ESM and CommonJS demos were run on Node.js 26.15.1 against this build: sign-in, every page, user create, edit and delete, file uploads, the 404 page, and sessions stored in Redis all work.
- **An empty `allow_unauthenticated` now protects every route** — With authentication enabled and `allow_unauthenticated` empty or unset, every URL used to be reachable without logging in, contrary to the documentation. Now every route except the login URL (`failure_redirect`) requires a login, as documented. If your app relied on the old behavior, list the public URLs in `allow_unauthenticated`. Apps with authentication disabled are not affected.
- **`baseUrl` and `currentPath` moved from `app.locals` to `res.locals`** — They are per-request values, but were written to `app.locals`, which every request shares, so a page could render with the path of another request that arrived at the same time. In templates, `{{baseUrl}}` and `{{currentPath}}` work as before. Code that read `app.locals.baseUrl` or `app.locals.currentPath` has to read `res.locals` instead.
- **`formatDate` now honors its locale argument** — moment was bundled into `dist/`, where it could not load its locale files, so `{{formatDate 'MMMM' date 'ja'}}` printed English month names. moment is now loaded from your `node_modules` and the locale applies. Templates that pass a locale will print localized names.
- **`isFunction`, `isAsyncFunction` and `isObject` return strict booleans** — `isFunction` and `isAsyncFunction` returned the input itself for `''`, `0`, `null` and `undefined`, and now return `false`. `isFunction` now returns `true` for generator functions. `isObject` now returns `true` only for plain objects, and `false` for `Date`, `Map` and class instances.

- **CORS no longer allows cookies from every origin** — With `cors_enabled: true`, every response carried `Access-Control-Allow-Credentials: true` next to the echoed origin, so any website could call the app with a visitor's session cookie and read the response. The header is now left out by default, so pages on other origins cannot read responses to requests sent with cookies. The new `cors_allow_cookies` option lists the origins that get it: an array of strings and regular expressions, a function, or `true` for every origin. Calls that authenticate with an `Authorization` header and send no cookies are not affected. If pages on another origin call your app with the session cookie, add their origins to `cors_allow_cookies`. Responses now also carry `Vary: Origin`.

### Fixed

- **`hook_handle_error` can be async** — The hook's promise was not awaited, so a rejecting async hook left the request hanging. It is now awaited. If the hook throws or rejects, the response is a 500.
- **`block` no longer fails on pages without `contentFor`** — A layout with `{{{block "name"}}}` threw a TypeError, and the page answered 500, when the page never called `contentFor`. The block now renders empty, or its default content for `{{#block}}`.
- **`cacheBusting` and `stripTags` work with omitted arguments in templates** — Handlebars passes its options object in place of omitted arguments. `{{cacheBusting '/css/app.css'}}` threw when the file existed, and `{{{stripTags html '<strong>'}}}` printed `[object Object]`. Both now behave as documented.
- **`formatDate` treats `0` as a date** — `formatDate(format, 0)` printed the current time. It now prints the Unix epoch.
- **`formatBytes` keeps a valid unit** — Values below 1 printed `undefined` as the unit (`512undefined`), and so did values of 1024 YB and above. They now print in Bytes and YB.
- **CORS no longer sends `Access-Control-Allow-Origin: undefined`** — Requests without an `Origin` header got the string `undefined` as the allowed origin. The header is now left out for them.
- **CORS allows `PATCH`** — `Access-Control-Allow-Methods` listed GET, POST, PUT and DELETE only, so browsers blocked cross-origin `PATCH` requests at the preflight. `PATCH` is now listed.
- **A user whose `id` is `0` can log in** — Serializing the session treated `0` as missing and failed with a 500.
- **The login URL accepts AJAX login requests** — Unauthenticated AJAX requests to the login URL got a 401 unless the URL was in `allow_unauthenticated`. The login URL is now always reachable.
- **`router_dir` can have any name** — Route files were only loaded when their path contained `/routes`, so a `router_dir` such as `<cwd>/handlers` silently loaded nothing. The URL is now derived from the path relative to `router_dir`.
- **Route files are registered in a fixed order** — They were registered in the order the file system listed them, which differs between machines. They are now sorted by path, so when two route files can match the same URL, the same one wins everywhere.
- **`DatabaseManager.getInstance()` creates one instance under concurrent calls** — Calls that arrived while the first one was loading the configuration each created their own Sequelize instance, and `close()` closed only one of them.

### Documentation

- **Upload examples match on `req.baseUrl`** — `resolve_middleware` runs inside the route file's router, so `req.path` is the path within the file (`/`), and the examples comparing it with `/api/avatar` never matched. They now compare `req.baseUrl`, the URL of the route file.
- **The `mount()` example adds routes before mounting** — It showed routes added after `mount()`, which are never reached because `mount()` ends with the 404 and error handlers.
- **Corrected defaults** — `beforeRender` defaults to `() => {}` and `resolve_middleware` to `() => null`, not `undefined`.
- **Migration guide** — What to change when upgrading from v5. See [docs/migration-v6.md](docs/migration-v6.md).

### Changed

- **Dependencies updated** — connect-redis 9 → 11, redis 5 → 6, dotenv 17 → 18, glob 14 → 15, express-handlebars 9 → 10. No config changes needed on your end.
  - connect-redis 11 is ESM only. The CommonJS build loads it with `require()`, which Node.js 26 supports for ES modules.
  - redis 6 uses the RESP3 protocol by default. Sessions in Redis were checked with Redis 8.12.2.
- **Unit tests** — 444 tests under `__tests__/`, run against both `dist/build.mjs` and `dist/build.cjs` with `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md).

### Security

| Package | Before | After | Severity | What was fixed |
|---------|--------|-------|----------|----------------|
| minimatch | 11.0.9 | 11.0.17 | Low | Proto key bypasses cache-key weighting in the shared matcher cache ([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)). Bundled into `dist/` through glob |

**Not fixed yet**

- **uuid 8.3.2** (Moderate, [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq)) — Comes from Sequelize 6, which pins `uuid@^8`. Sequelize is installed by your app, not bundled, so this can only be fixed upstream.

## [5.1.1] - 2026-11-18

Security release. No API changes, no config changes — just update.

### Security

Dependencies with known vulnerabilities have been updated. Most of them are bundled into `dist/`, so the fixes ship inside Express Sweet itself, not only through your lockfile.

**Direct dependencies** — the version ranges in `package.json` were raised.

| Package | Before | After | Severity | What was fixed |
|---------|--------|-------|----------|----------------|
| express | 5.2.1 | 5.3.0 | — | Pulls in the fixed proxy-addr, qs and body-parser below |
| express-handlebars | 8.0.7 | 9.0.6 | — | Pulls in the fixed glob and handlebars below |
| glob | 13.0.6 | 14.0.6 | Moderate | Aborted async walks kept reading directories in the background ([GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)) |
| multer | 2.2.0 | 2.5.0 | High | Five denial-of-service issues in multipart parsing and aborted uploads, plus a file size limit bypass ([GHSA-wc9g-mqfw-jrwm](https://github.com/advisories/GHSA-wc9g-mqfw-jrwm) and others) |
| morgan | 1.11.0 | 1.12.1 | Moderate | Log forging and log injection via unescaped characters ([GHSA-jxfw-x594-9x9m](https://github.com/advisories/GHSA-jxfw-x594-9x9m), [GHSA-9f6g-j8ch-79g4](https://github.com/advisories/GHSA-9f6g-j8ch-79g4)) |
| moment | 2.30.1 | 2.31.0 | Moderate | Path traversal via a crafted locale name ([GHSA-4p3w-j4w9-5jqw](https://github.com/advisories/GHSA-4p3w-j4w9-5jqw)) |

**Indirect dependencies** — updated through the packages above.

| Package | Before | After | Severity | What was fixed |
|---------|--------|-------|----------|----------------|
| handlebars | 4.7.9 | 4.7.10 | Critical | JavaScript injection in template compilation ([GHSA-8r5x-fm3f-whwj](https://github.com/advisories/GHSA-8r5x-fm3f-whwj), [GHSA-p8wg-vrv2-v86f](https://github.com/advisories/GHSA-p8wg-vrv2-v86f), [GHSA-xw65-4hp5-5hc7](https://github.com/advisories/GHSA-xw65-4hp5-5hc7)) |
| proxy-addr | 2.0.7 | 2.0.8 | Critical | IP spoofing via IPv4-mapped IPv6 addresses when `trust proxy` uses subnets ([GHSA-jqcg-44mw-7w3h](https://github.com/advisories/GHSA-jqcg-44mw-7w3h)) |
| body-parser | 2.3.0 | 2.4.0 | High | Denial of service via trailing bytes after a compressed body ([GHSA-27r3-jxmh-p828](https://github.com/advisories/GHSA-27r3-jxmh-p828)) |
| qs | 6.15.3 | 6.17.1 | Moderate | Array limit bypass and two denial-of-service issues ([GHSA-x5fp-wj9c-mxmx](https://github.com/advisories/GHSA-x5fp-wj9c-mxmx) and others) |
| minimatch | 10.2.6 | 11.0.9 | Moderate | Denial of service via pattern amplification ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)) |
| brace-expansion | 5.0.9 | 5.0.13 | High | Three CPU and stack exhaustion issues ([GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) and others) |

**Not fixed yet**

- **uuid 8.3.2** (Moderate, [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq)) — Comes from Sequelize 6, which pins `uuid@^8`. Sequelize is installed by your app, not bundled, so this can only be fixed upstream.

### Node.js 18

Still supported. The ESM and CommonJS demos were run on Node.js 18.20.8 against this build: sign-in, every page, the 404 page and file uploads all work.

On Node.js 18, `npm install` now prints `EBADENGINE` warnings, because express-handlebars 9 declares Node.js 22.23.5+ and minimatch, brace-expansion and lru-cache declare Node.js 20+. They are warnings only and the install succeeds — unless your project sets `engine-strict=true`, in which case npm stops with an error.

## [5.1.0] - 2026-08-18

### Added

- **`hook_after_env_load` config hook** — Run your own code right after environment variables are loaded and before database models are initialized. Useful for decrypting secrets, pulling values from a secret manager, or validating required variables — anything written to `process.env` there is visible to `config/database.js` and every model. Sync or async; throwing aborts `mount()`. The hook runs even when `env_path` is unset, so `.env` is not required. See [docs/configuration.md](docs/configuration.md).

### Changed

- **`global.loadedEnv` now means "the environment step finished"** — It used to be set only when an `.env` file was actually parsed, so it stayed `false` forever when `env_path` was unset. It is now set once the environment step completes either way. Only affects apps that read the flag directly; the library itself uses it solely as a re-entry guard.
- **Dependencies updated** — 82 patch and minor bumps across the tree, Rollup, Terser, express-handlebars, multer, morgan and redis among them. No API changes, nothing removed.

## [5.0.0] - 2026-03-13

The biggest release yet. Cleaner API surface, proper documentation, and a leaner dependency tree.

### Breaking Changes

- **Flatter imports** — No more digging into nested namespaces.

  | Before (v4) | After (v5) |
  |-------------|------------|
  | `expx.services.Authentication` | `expx.Authentication` |
  | `expx.middlewares.*` | `expx.middleware.*` |
  | `expx.interfaces.*` | `expx.types.*` |
  | `expx.handlebars_helpers.*` | `expx.helpers.*` |

- **Shorter middleware names** — Internal middleware functions renamed for consistency: `corsPolicy` → `cors`, `envLoader` → `env`, `globalVariables` → `globals`, `httpParser` → `parser`, `localVariables` → `locals`, `viewEngine` → `views`, `urlRouter` → `router`, `authentication` → `auth`. Only matters if you import middleware directly; `mount()` users are unaffected.

- **`mariadb` no longer bundled** — Install your own dialect driver (`npm install mariadb`, `mysql2`, `pg`, etc.).

### Changed

- **Dependencies updated** — connect-redis v9, glob v13, dotenv v17, multer v2. No config changes needed on your end.

### Added

- **Full documentation suite** — Hand-written reference docs covering every config option, every helper, every API method. See [docs/](docs/).
- **Migration guide** — Step-by-step upgrade path from v4. See [docs/migration-v5.md](docs/migration-v5.md).
- **Config examples** — Ready-to-use ESM and CJS config templates in [examples/](examples/). Copy, fill in your values, done.
- **Demo app** — Full-featured sample app with auth, CRUD, file uploads, and error pages. Both ESM and CommonJS versions included. See [demo/](demo/).

## [4.0.0] - 2025-12-19

Express 5 lands. File uploads get first-class support. Middleware goes functional.

### Breaking Changes

- **Express 5** — Requires Node.js 18+. Route regex syntax changed: `/:param(\\d+)` is out, named capture groups are in.

  ```js
  // Express 4
  router.get('/:userId(\\d+)', handler);

  // Express 5
  router.get(/^\/(?<userId>\d+)$/, handler);
  ```

  See the [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5.html) for full details.

- **Function-based middleware** — All middleware refactored from classes to plain functions. Internal change only; `mount()` handles everything automatically.

### Added

- **File uploads** — Multer integration with per-route middleware resolution. Configure once in `config/upload.js`, and uploads just work. Single files, arrays, multiple fields, memory or disk storage.

### Fixed

- **Invalid Host header** — No more `ERR_INVALID_URL` crashes. `baseUrl` gracefully falls back to `undefined` when URL construction fails.

## [3.0.2] - 2025-11-28

### Changed

- **CORS expanded** — Added support for `Authorization`, `Cache-Control`, `If-None-Match`, `If-Modified-Since`, `Range`, and `X-CSRF-Token` headers. OPTIONS preflight handled automatically.

## [3.0.1] - 2025-09-02

### Changed

- Added pool configuration examples to sample database configs.

## [3.0.0] - 2025-08-26

Database layer rebuilt from the ground up. One connection pool, shared across all models.

### Breaking Changes

- **`Database` class removed** — Replaced by `DatabaseManager` singleton. All models share a single connection for better performance.

  ```js
  // Before
  const config = await expx.utils.loadDatabaseConfig();
  const db = new expx.database.Database(config.database, config.username, config.password, config);

  // After
  const db = await expx.database.DatabaseManager.getInstance();
  ```

### Added

- **DatabaseManager** — Full lifecycle control: `getInstance()`, `isConnected()`, `getConfig()`, `getSequelizeOptions()`, `close()`.
- **HTTP logging** — Morgan support via `config/logging.js`. Pick your format (`combined`, `dev`, `tiny`, etc.) and optionally skip routes like `/health`.

### Changed

- Updated Sequelize to v6.37.7.

## [2.0.9] - 2025-08-12

### Added

- `Database.getConfig()` — Retrieve the current database configuration at runtime.

### Changed

- Updated Multer to v2.0.2.

## [2.0.8] - 2025-07-29

### Changed

- Documentation improvements for `Database.isConnect()`.

## [2.0.7] - 2025-07-22

### Changed

- Security updates across core dependencies: Express 4.21.2, express-session 1.18.2, body-parser 2.2.0, cookie-parser 1.4.7, morgan 1.10.1.

## [2.0.6] - 2025-02-09

### Fixed

- Logout redirect now works correctly when the redirect URL contains query parameters.

## [2.0.5] - 2025-02-04

### Added

- **`stripTags` helper** — Strip or selectively keep HTML tags in templates. Supports allowlists and custom replacement characters.

## [2.0.4] - 2025-01-14

### Added

- **`findObjectInArray` helper** — Look up objects in an array by field value, right from your templates.

## [2.0.3] - 2024-09-03

### Breaking Changes

- **Template engine switched** — Moved from `express-hbs` to `express-handlebars`. `block` and `contentFor` helpers preserved for backward compatibility.
- **Database class instantiation** — `Database` is now a class you instantiate, not a static singleton.
- **Async everywhere** — All middleware, config loaders, and services now return Promises.

### Changed

- Full ESM compliance. Dynamic imports replace `require()`.
- Updated Passport.js to v0.7.0.

## [2.0.2] - 2024-09-01

### Changed

- Updated Express to 4.19.2, Rollup to v4.
- Build output renamed: `build.common.js` → `build.cjs`, `build.esm.js` → `build.mjs`.
- Express is now a peer dependency — install it yourself for version flexibility.

## [2.0.1] - 2024-04-05

### Changed

- Removed `nodejs-shared` dependency.

## [2.0.0] - 2024-03-24

### Breaking Changes

- **AWS SDK removed** — `AWSRekognitionClient` and `AWSSesClient` moved to the [aws-sdk-extension](https://www.npmjs.com/package/aws-sdk-extension) package.

## [1.1.1] - 2024-03-23

### Changed

- Added a warning when secure cookies are used over HTTP — catches a common misconfiguration before it bites you.

## [1.1.0] - 2024-03-06

### Changed

- Dependency updates: Express 4.18.3, Multer 1.4.5-lts.1, express-session 1.18.0, Sequelize 6.37.1, mariadb 3.2.3, Moment.js 2.30.1.

## [1.0.44] - 2023-12-30

### Added

- Session cookie `Secure` and `HttpOnly` flags are now configurable via `config/authentication.js`.

## [1.0.43] - 2023-12-30

### Added

- Session cookie name is now configurable.

## [1.0.42] - 2023-08-31

### Changed

- TypeScript 5.2.2. Updated Redis (v4.6.8) and connect-redis (v7.1.0).

## [1.0.41] - 2023-08-04

### Changed

- Face search now supports an option to throw on missing or multiple face matches.

## [1.0.40] - 2023-08-04

### Fixed

- Face search returns `null` instead of throwing when no face is found in the image.

## [1.0.39] - 2023-07-24

### Changed

- AWS Rekognition error classes renamed for clarity: consistent `Face` prefix with `Failed`/`Missing`/`Multiple` suffixes.

## [1.0.38] - 2023-07-17

### Fixed

- Login user data is now accessible in the `beforeRender` view hook.

## [1.0.37] - 2023-07-17

### Added

- `beforeRender` hook now supports async functions.
- **Math helpers** — `add`, `sub`, `multiply`, `divide`, `ceil`, `floor`, `abs` available in templates.

## [1.0.36] - 2023-07-12

### Changed

- `is_ajax` option moved from `config/authentication.js` to `config/config.js`.
- Error handling replaced with hookable `hook_handle_error` for full control over error responses.

## [1.0.35] - 2023-07-11

### Changed

- `failure_redirect` now accepts a function for dynamic redirect URLs.
- `Authentication.failureRedirect()` takes both `req` and `res` (was `res` only).

## [1.0.34] - 2023-07-01

### Fixed

- Unauthenticated AJAX requests now return 401 (was 403).

## [1.0.33] - 2023-07-01

### Added

- **`regexMatch` helper** — Regex pattern matching in templates.

## [1.0.32] - 2023-07-01

### Fixed

- Cookies are now accessible in `beforeRender` hook.

## [1.0.31] - 2023-06-29

### Breaking Changes

- **Helper names switched to camelCase** — `not_empty` → `notEmpty`, `format_date` → `formatDate`, `cache_busting` → `cacheBusting`, `json_stringify` → `jsonStringify`, `json_parse` → `jsonParse`, `format_bytes` → `formatBytes`.

### Added

- **`number2locale` helper** — Locale-aware number formatting in templates.

## [1.0.30] - 2023-06-26

### Fixed

- AWS Rekognition credentials passing corrected.

## [1.0.29] - 2023-06-20

### Added

- **AWS SES client** — Send emails via Amazon SES.

### Changed

- Class internals switched from soft private (`_var`) to hard private (`#var`).

## [1.0.28] - 2023-06-16

### Changed

- AWS SDK upgraded from v2 to v3.

## [1.0.27] - 2023-06-12

### Changed

- `beforeRender` hook now receives the request object for accessing request data during rendering.

## [1.0.26] - 2023-06-11

### Changed

- Sequelize upgraded from v5 to v6.
- Debug logging now requires `SWEET_DEBUG=true` in your `.env` file.

## [1.0.25] - 2022-11-24

### Added

- **`formatBytes` helper** — Human-readable byte sizes in templates (`1024` → `1KB`).

## [1.0.24] - 2022-10-24

### Added

- AJAX request detection option in authentication config for custom XHR/fetch handling.

## [1.0.23] - 2022-10-20

### Added

- `authenticate_user` callback now receives the full request object as its third parameter.

## [1.0.22] - 2022-07-27

### Added

- **`beforeRender` hook** — Set local variables available in every view, right before rendering.

## [1.0.21] - 2022-05-26

### Added

- Face indexing can now return details: gender, emotion, age group.

## [1.0.20] - 2022-05-25

### Added

- Face detection can now return details: emotion, gender, age group.

## [1.0.19] - 2022-05-20

### Added

- **`formatDate` helper** — Moment.js date formatting in templates.

## [1.0.18] - 2022-05-18

### Added

- **Redis session store** — Store authentication sessions in Redis instead of memory. Just set `session_store: 'redis'` in your auth config.

## [1.0.17] - 2022-05-17

### Changed

- Documentation and variable naming improvements.

## [1.0.16] - 2022-02-14

### Fixed

- Missing build files added to the published package.

## [1.0.15] - 2022-02-14

### Changed

- `allow_unauthenticated` now accepts RegExp patterns alongside strings.

## [1.0.14] - 2022-01-17

### Changed

- `empty` helper now works with any type, not just arrays.

## [1.0.13] - 2021-12-13

### Added

- `Model.begin()` now accepts transaction options (isolation level, type).

## [1.0.12] - 2021-11-16

### Added

- **`Model.query()` — Raw SQL execution.** Run prepared statements and typed queries directly from your models.

## [1.0.11] - 2021-11-10

### Fixed

- Database config now loads after `NODE_ENV` is set, ensuring the correct environment config is used.

## [1.0.10] - 2021-10-19

### Changed

- Face search results now include similarity scores.

## [1.0.9] - 2021-10-13

### Changed

- Updated `sharp` to v0.29.1 — statically linked libvips, no more Python dependency.

## [1.0.8] - 2021-09-25

### Fixed

- Default router is now accessible from its own endpoint URL.

## [1.0.7] - 2021-08-13

### Added

- `Model.where()` — Create WHERE conditions on function results.

## [1.0.6] - 2021-08-13

### Added

- `Model.fn()`, `Model.col()`, `Model.literal()` — SQL functions, column references, and raw literals in queries.

## [1.0.5] - 2021-08-12

### Changed

- Multipart field size limit removed (was 1MB, now unlimited).

## [1.0.4] - 2021-06-13

### Fixed

- `app.locals.currentPath` now reflects the actual current URL, not the referrer.

## [1.0.3] - 2021-06-13

### Changed

- `app.locals.currentPath` is now a clean pathname without query string or fragment.

## [1.0.2] - 2021-06-10

### Fixed

- Model preloading now works correctly in CommonJS environments.

### Changed

- Updated Rollup to v2.51.

## [1.0.1] - 2021-06-02

### Fixed

- ESM default export options now load correctly.

## [1.0.0] - 2021-05-31

Initial release. Express.js extension library with Sequelize ORM, Passport.js authentication, Handlebars views, file-based routing, and AWS Rekognition integration.

[1.0.0]: https://github.com/shumatsumonobu/express-sweet/releases/tag/v1.0.0
[1.0.1]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.0...v1.0.1
[1.0.2]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.1...v1.0.2
[1.0.3]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.2...v1.0.3
[1.0.4]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.3...v1.0.4
[1.0.5]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.4...v1.0.5
[1.0.6]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.5...v1.0.6
[1.0.7]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.6...v1.0.7
[1.0.8]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.7...v1.0.8
[1.0.9]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.8...v1.0.9
[1.0.10]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.9...v1.0.10
[1.0.11]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.10...v1.0.11
[1.0.12]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.11...v1.0.12
[1.0.13]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.12...v1.0.13
[1.0.14]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.13...v1.0.14
[1.0.15]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.14...v1.0.15
[1.0.16]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.15...v1.0.16
[1.0.17]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.16...v1.0.17
[1.0.18]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.17...v1.0.18
[1.0.19]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.18...v1.0.19
[1.0.20]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.19...v1.0.20
[1.0.21]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.20...v1.0.21
[1.0.22]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.21...v1.0.22
[1.0.23]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.22...v1.0.23
[1.0.24]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.23...v1.0.24
[1.0.25]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.24...v1.0.25
[1.0.26]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.25...v1.0.26
[1.0.27]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.26...v1.0.27
[1.0.28]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.27...v1.0.28
[1.0.29]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.28...v1.0.29
[1.0.30]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.29...v1.0.30
[1.0.31]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.30...v1.0.31
[1.0.32]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.31...v1.0.32
[1.0.33]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.32...v1.0.33
[1.0.34]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.33...v1.0.34
[1.0.35]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.34...v1.0.35
[1.0.36]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.35...v1.0.36
[1.0.37]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.36...v1.0.37
[1.0.38]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.37...v1.0.38
[1.0.39]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.38...v1.0.39
[1.0.40]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.39...v1.0.40
[1.0.41]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.40...v1.0.41
[1.0.42]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.41...v1.0.42
[1.0.43]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.42...v1.0.43
[1.0.44]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.43...v1.0.44
[1.1.0]: https://github.com/shumatsumonobu/express-sweet/compare/v1.0.44...v1.1.0
[1.1.1]: https://github.com/shumatsumonobu/express-sweet/compare/v1.1.0...v1.1.1
[2.0.0]: https://github.com/shumatsumonobu/express-sweet/compare/v1.1.1...v2.0.0
[2.0.1]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.0...v2.0.1
[2.0.2]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.1...v2.0.2
[2.0.3]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.2...v2.0.3
[2.0.4]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.3...v2.0.4
[2.0.5]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.4...v2.0.5
[2.0.6]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.5...v2.0.6
[2.0.7]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.6...v2.0.7
[2.0.8]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.7...v2.0.8
[2.0.9]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.8...v2.0.9
[3.0.0]: https://github.com/shumatsumonobu/express-sweet/compare/v2.0.9...v3.0.0
[3.0.1]: https://github.com/shumatsumonobu/express-sweet/compare/v3.0.0...v3.0.1
[3.0.2]: https://github.com/shumatsumonobu/express-sweet/compare/v3.0.1...v3.0.2
[4.0.0]: https://github.com/shumatsumonobu/express-sweet/compare/v3.0.2...v4.0.0
[5.0.0]: https://github.com/shumatsumonobu/express-sweet/compare/v4.0.0...v5.0.0
[5.1.0]: https://github.com/shumatsumonobu/express-sweet/compare/v5.0.0...v5.1.0
[5.1.1]: https://github.com/shumatsumonobu/express-sweet/compare/v5.1.0...v5.1.1
[6.0.0]: https://github.com/shumatsumonobu/express-sweet/compare/v5.1.1...v6.0.0
