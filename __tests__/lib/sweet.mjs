/**
 * Shared test utilities.
 *
 * Tests run against the built output in dist/, the code that is published to
 * npm. SWEET_TARGET picks the format: "esm" loads dist/build.mjs, "cjs" loads
 * dist/build.cjs. `npm test` runs every test file once per format.
 */
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * File URL of this module. Fixture files (models, routes, config) load Express
 * Sweet through it, so they get the same build as the test:
 *
 *   const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
 *   const {database: {Model}} = await loadSweet();
 *
 * Importing 'express-sweet' by name would always resolve to the ESM build, and
 * a relative path breaks once the fixture is copied by useFixtureCopy().
 */
process.env.SWEET_TEST_LIB = pathToFileURL(fileURLToPath(import.meta.url)).href;

/** Absolute path of the repository root. */
export const rootDir = path.resolve(here, '../..');

/** Absolute path of __tests__/fixtures. */
export const fixturesDir = path.resolve(here, '../fixtures');

/** The format under test: "esm" or "cjs". */
export const target = process.env.SWEET_TARGET === 'cjs' ? 'cjs' : 'esm';

/**
 * Loads Express Sweet in the format under test.
 * @returns {Promise<typeof import('../../types/index')>}
 */
export async function loadSweet() {
  if (target === 'cjs')
    return createRequire(import.meta.url)(path.join(rootDir, 'dist/build.cjs'));
  return import(path.join(rootDir, 'dist/build.mjs'));
}

/**
 * Loads a package the way a consuming app would, from the repository's
 * node_modules (express, sequelize and other externals).
 */
export function requireFromRoot(name) {
  return createRequire(path.join(rootDir, 'package.json'))(name);
}

/**
 * Makes a fixture app directory the current working directory.
 *
 * Express Sweet reads config/, routes/, models/ and views/ relative to
 * process.cwd(), and caches what it loads for the life of the process, so call
 * this once at the top of a test file, before mounting.
 * @param {string} name Directory name under __tests__/fixtures.
 * @returns {string} The absolute path of the fixture.
 */
export function useFixture(name) {
  const dir = path.join(fixturesDir, name);
  if (!fs.existsSync(dir))
    throw new Error(`Fixture not found: ${dir}`);
  process.chdir(dir);
  return dir;
}

/**
 * Copies a fixture to a fresh temporary directory and makes it the current
 * working directory. Use this when a test writes files (uploads, generated
 * config) so the fixture in the repository stays untouched.
 * @param {string} name Directory name under __tests__/fixtures.
 * @returns {{dir: string, cleanup: () => void}}
 */
export function useFixtureCopy(name) {
  const src = path.join(fixturesDir, name);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `sweet-${name}-`));
  fs.cpSync(src, dir, {recursive: true});
  // In the repository, the root package.json makes .js files ES modules. The
  // copy is outside it, so it needs its own.
  if (!fs.existsSync(path.join(dir, 'package.json')))
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type": "module"}\n');
  // Likewise, packages imported by name (express and so on) are found through
  // the repository's node_modules.
  fs.symlinkSync(path.join(rootDir, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  process.chdir(dir);
  return {dir, cleanup: () => fs.rmSync(dir, {recursive: true, force: true})};
}

/**
 * Mounts Express Sweet on a new Express app and starts listening on a free
 * port.
 * @param {(app: import('express').Express) => void} [beforeMount] Runs before mount().
 * @param {(app: import('express').Express) => void} [afterMount] Runs after mount().
 * @returns {Promise<{app: import('express').Express, url: string, close: () => Promise<void>}>}
 */
export async function startApp({beforeMount, afterMount} = {}) {
  const sweet = await loadSweet();
  const express = requireFromRoot('express');
  const app = express();
  if (beforeMount)
    await beforeMount(app);
  await sweet.mount(app);
  if (afterMount)
    await afterMount(app);
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const {port} = server.address();
  return {
    app,
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise(resolve => {
      server.closeAllConnections();
      server.close(() => resolve());
    }),
  };
}

/**
 * A fetch wrapper that keeps cookies between requests, like a browser session.
 * Redirects are not followed, so tests can assert on 302 responses.
 */
export function createClient(baseUrl) {
  const jar = new Map();
  return async function request(pathname, init = {}) {
    const headers = new Headers(init.headers);
    if (jar.size)
      headers.set('cookie', [...jar].map(([k, v]) => `${k}=${v}`).join('; '));
    const res = await fetch(baseUrl + pathname, {redirect: 'manual', ...init, headers});
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const i = pair.indexOf('=');
      jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
    return res;
  };
}
