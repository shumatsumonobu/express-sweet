# Contributing

How to build Express Sweet, run its unit tests and run its demos locally.

## Requirements

Building and running both need Node 26.14 or later, the minimum declared in `engines`. express-handlebars 10 requires it.

If your machine has an older Node, use the Docker setup below instead of installing anything.

## Docker

`docker/Dockerfile` builds an Amazon Linux 2023 image, matching the production environment, with the Node version passed in as a build argument. There are three compose files: one for the build and the tests, and one for each demo.

Build the library first, from the repository root:

```bash
docker compose run --rm build
```

Run the unit tests (this builds first):

```bash
docker compose run --rm test
```

Then run either demo:

```bash
cd demo/esm && docker compose up     # http://localhost:3000
cd demo/cjs && docker compose up     # http://localhost:3001
```

The build and demo containers run Node 26.15.1. The demos install only the library's runtime dependencies (`npm ci --omit=dev`), which reproduces what someone installing Express Sweet from npm ends up with. That combination is the check on the `engines` field: if a demo stops working there, `>=26.14.0` is claiming more than the code delivers.

The two demos have separate compose files rather than one with two services. They would otherwise share a `node_modules` volume and run `npm ci` against it concurrently, and `npm ci` wipes the directory before installing.

Because the compose files are separate, the demos do not wait for a build. Run the build first — `dist/` has to exist.

The repository is bind mounted at `/app`, and every `node_modules` directory is a named volume layered on top of that mount, so the host's copies are not shadowed.

A demo links to the repository root, and Node resolves that symlink to its real path, so `express` and `sequelize` are looked up in `/app/node_modules` rather than in the demo's own directory. Sequelize loads the dialect driver from alongside itself, so `mariadb` is symlinked there from the demo's copy.

Each demo also starts a MariaDB container and seeds it from `ddl.sql` on first run. Later runs skip both installing and seeding.

From `3.5.1` the `mariadb` driver is ESM only, and Sequelize loads it with `require()`. Node 26 can `require()` an ES module, so the demos use the latest `3.5` release.

## Without Docker

Building and running a demo need Node 26.14 or later. A demo also needs a reachable MariaDB server.

```bash
npm install
npm run build
```

For a demo, point `demo/esm/.env` at your server first. `DB_PASSWORD_B64` holds the password base64 encoded — `hook_after_env_load` decodes it — so encode yours rather than pasting it in plain text:

```bash
node -p "Buffer.from('your-password').toString('base64')"
```

Then:

```bash
cd demo/esm
npm install
npm run setup     # creates the table and seeds two users
node app.js
```

The demos declare `"express-sweet": "file:../.."`, so `npm install` symlinks them to the repository root. Re-running `npm run build` at the root is enough to pick up library changes — no reinstall needed in `demo/esm` or `demo/cjs`.

## Tests

The unit tests live in `__tests__/` and use the Node test runner (`node:test`), so there is no test framework to install. They test the built output, the code that is published to npm: every test file runs twice, once against `dist/build.mjs` and once against `dist/build.cjs`. Build before testing.

```bash
npm run build
npm test                                              # all tests, both formats
npm test -- __tests__/helpers/math.test.mjs           # one file, both formats
SWEET_TARGET=cjs npm test                             # one format only
```

| Path | Contents |
|------|----------|
| `__tests__/helpers/` | Handlebars helpers, called directly and rendered through templates |
| `__tests__/utils/` | Type checks and config loaders |
| `__tests__/middleware/` | Middleware and `mount()`, through real HTTP requests |
| `__tests__/database/` | `DatabaseManager`, `Model` and model loading, against MariaDB |
| `__tests__/fixtures/` | Small apps with their own `config/`, `routes/`, `views/` and `models/` |
| `__tests__/lib/sweet.mjs` | Loads the build under test and starts apps on a free port |

Express Sweet reads `config/` from the current directory and caches it for the life of the process, so each test file `chdir`s into one fixture. The test runner gives every file its own process.

The database and Redis session tests need servers. `docker compose run --rm test` starts MariaDB and Redis and passes their addresses in `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_NAME`, `TEST_DB_USER`, `TEST_DB_PASSWORD` and `TEST_REDIS_URL`. Outside Docker, set those variables yourself.

A test that documents a known bug, rather than passing, is marked with the `todo` option, which keeps the run green and lists the test as todo.

## Layout

| Path | Contents | Generated |
|------|----------|-----------|
| `src/` | TypeScript source | no |
| `__tests__/` | Unit tests and their fixture apps | no |
| `dist/` | Rollup output, `build.mjs` and `build.cjs` | yes |
| `types/` | Type declarations | yes |
| `docs/` | Hand-written reference documentation | no |
| `examples/` | Config templates for consuming apps | no |
| `demo/` | Runnable demo apps, ESM and CommonJS | no |
| `docker/` | Development container | no |
| `screenshots/` | README images and the `mount-flow.mmd` diagram source | partly |

Everything in the table is committed, generated output included, because the published package ships prebuilt code. Rebuild `dist/` and `types/` whenever `src/` changes, and include them in the same commit.

## Build details

`npm run build` runs `prebuild` first, which deletes `dist/` and `types/` before Rollup regenerates them. A failed build therefore leaves both directories missing — restore them with `git checkout -- dist types` if you need the previous output back.

The diagram in the README is generated from `screenshots/mount-flow.mmd`:

```bash
npm run diagram
```

## Documentation

Reference docs are hand-written markdown under `docs/`, not generated from JSDoc. When you add a configuration option, update every place that lists options:

- `src/types/` — the interface and its JSDoc
- `src/utils/load*Config.ts` — the default value
- `docs/configuration.md` — the option table
- `examples/esm/` and `examples/cjs/` — the config templates
- `README.md` — the config file summary table
- `CLAUDE.md` — the architecture overview
- `CHANGELOG.md`
