# Migration from v5 to v6

This guide is for apps built on Express Sweet v5 that are upgrading to v6. It lists the changes that need action on your side and how to check for each one. For every change in the release, see the [CHANGELOG](../CHANGELOG.md).

## Node.js 26.14 or later

v6 requires Node.js 26.14 or later (`engines` is `>=26.14.0`). express-handlebars 10, which v6 uses, requires 26.14.

Upgrade Node.js before upgrading Express Sweet. On Amazon Linux 2023, Node.js 26 is available as the `nodejs26` package.

## Empty `allow_unauthenticated` protects every route

**Who is affected:** apps with authentication enabled and `allow_unauthenticated` empty or unset.

In v5, an empty `allow_unauthenticated` left every URL reachable without logging in, contrary to the documentation. In v6, every route except the login URL (`failure_redirect`) requires a login.

**What to do:** list the URLs that must stay public.

```js
// config/authentication.js
export default {
  enabled: true,
  failure_redirect: '/login',
  allow_unauthenticated: ['/about', /^\/api\/public\//],
  // ...
};
```

A string matches any path that contains it, so `'/'` would make every URL public. Use a regular expression to match a path exactly.

## `baseUrl` and `currentPath` moved to `res.locals`

**Who is affected:** code that reads `app.locals.baseUrl` or `app.locals.currentPath`.

They are values of each request, but v5 wrote them to `app.locals`, which every request shares. A page could render with the path of another request that arrived at the same time.

**What to do:** read them from `res.locals`.

```js
// v5
router.get('/', (req, res) => {
  const url = req.app.locals.baseUrl;
});

// v6
router.get('/', (req, res) => {
  const url = res.locals.baseUrl;
});
```

Templates need no change. `{{baseUrl}}` and `{{currentPath}}` work as before.

## CORS no longer allows cookies from every origin

**Who is affected:** apps with `cors_enabled: true` that pages on another origin call with the user's session cookie.

In v5, every CORS response carried `Access-Control-Allow-Credentials: true` with the requesting origin echoed back. Any website could call the app with a visitor's session cookie and read the response. In v6, that header is not sent unless you allow the origin.

**What to do:** list the origins that call your app with cookies in the new `cors_allow_cookies` option.

```js
// config/config.js
export default {
  cors_enabled: true,
  cors_allow_cookies: ['https://app.example.com', /^https:\/\/[a-z]+\.example\.com$/],
};
```

Calls that authenticate with an `Authorization` header and send no cookies are not affected. See [cors_allow_cookies](configuration.md#cors_allow_cookies) for every value it accepts.

## `formatDate` applies its locale argument

**Who is affected:** templates that pass a locale to `formatDate`, such as `{{formatDate 'MMMM' date 'ja'}}`.

In v5, moment was bundled into the library, where it could not load its locale files, so the locale argument was ignored and every date printed in English. In v6, moment is loaded from your `node_modules` and the locale applies.

**What to do:** check the pages that pass a locale. Month and weekday names now print in that language. Calls without a locale print the same as before.

## `isFunction`, `isAsyncFunction` and `isObject` return strict booleans

**Who is affected:** code that calls `expx.utils.isFunction`, `expx.utils.isAsyncFunction` or `expx.utils.isObject`.

| Function | Input | v5 | v6 |
|----------|-------|----|----|
| `isFunction` | `''`, `0`, `null`, `undefined` | The input itself | `false` |
| `isFunction` | Generator function | `false` | `true` |
| `isAsyncFunction` | `''`, `0`, `null`, `undefined` | The input itself | `false` |
| `isObject` | `Date`, `Map`, class instance | `true` | `false` |

**What to do:** check the calls whose input can be one of the values above. `isObject` now returns `true` only for plain objects (`{}` and `Object.create(null)`).

## Errors thrown by `hook_handle_error` return a 500

**Who is affected:** apps with a `hook_handle_error` that can throw, or an async one that can reject.

In v5, the hook was not awaited, so a rejecting async hook left the request without a response. In v6, the hook is awaited. If it throws or rejects, the error is logged and the response is a 500, even if the hook set another status before throwing.

**What to do:** nothing, unless you relied on a status set before the throw. Catch the error inside the hook to send a different response.

## Configuration to review

The following v5 behavior is unchanged, but the v5 documentation showed examples that do not work. Check whether your app copied them.

### `resolve_middleware` compares `req.path`

`resolve_middleware` runs inside the router of the route file, so `req.path` is the path within that file. For `routes/api/avatar.js`, `req.path` is `/`, not `/api/avatar`, and a comparison with `/api/avatar` never matches. Compare `req.baseUrl`, the URL of the route file.

```js
// config/upload.js
export default {
  enabled: true,
  resolve_middleware: (req, multer) => {
    // v5 documentation: never matches
    // if (req.path === '/api/avatar' && req.method === 'POST') {
    if (req.baseUrl === '/api/avatar' && req.method === 'POST') {
      const upload = multer({storage: multer.memoryStorage()});
      return upload.single('avatar');
    }
    return null;
  },
};
```

### Routes added after `mount()`

`mount()` ends with the 404 and error handlers, so a route added to the app after `mount()` is never reached. Add it before `mount()`, or put it in a file under `routes/`.

```js
const app = express();
app.get('/health', (req, res) => res.send('ok'));
await expx.mount(app);
```

## Dependency changes

The dependencies below crossed a major version. They are bundled into the library, so your app needs no change for them.

| Package | v5.1.1 | v6 |
|---------|--------|-----|
| `connect-redis` | ^9.0.0 | ^11.0.0 |
| `redis` | ^5.11.0 | ^6.4.0 |
| `express-handlebars` | ^9.0.6 | ^10.0.1 |
| `glob` | ^14.0.6 | ^15.0.8 |
| `dotenv` | ^17.3.1 | ^18.0.10 |

redis 6 uses the RESP3 protocol by default. Sessions stored in Redis 8.12.2 were checked with v6.

If you pinned `mariadb` below `3.5.1` for v5, as the [v5 migration guide](migration-v5.md) advised, you can remove the pin. From `3.5.1` the driver is ESM only, and Node.js 26 can load it with `require()`.

## Migration checklist

1. Upgrade Node.js to 26.14 or later
2. If authentication is enabled and `allow_unauthenticated` is empty, list the public URLs in it
3. Replace `app.locals.baseUrl` and `app.locals.currentPath` with `res.locals`
4. If pages on another origin call your app with cookies, list those origins in `cors_allow_cookies`
5. Check the pages that pass a locale to `formatDate`
6. Check the calls to `isFunction`, `isAsyncFunction` and `isObject`
7. Compare `req.baseUrl` instead of `req.path` in `resolve_middleware`
8. Move routes added after `mount()` before it
