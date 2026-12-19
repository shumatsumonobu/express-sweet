/**
 * Runs every test file under __tests__ twice: against dist/build.mjs (ESM) and
 * against dist/build.cjs (CommonJS). Build first with `npm run build`.
 *
 *   npm test                                   all tests, both formats
 *   npm test -- __tests__/helpers/math.test.mjs   one file, both formats
 *   SWEET_TARGET=cjs npm test                  one format only
 */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const file of ['dist/build.mjs', 'dist/build.cjs']) {
  if (!fs.existsSync(path.join(rootDir, file))) {
    console.error(`${file} not found. Run \`npm run build\` first.`);
    process.exit(1);
  }
}

const files = process.argv.slice(2);
const patterns = files.length ? files : ['__tests__/**/*.test.mjs'];
const targets = process.env.SWEET_TARGET ? [process.env.SWEET_TARGET] : ['esm', 'cjs'];

let failed = false;
for (const target of targets) {
  console.log(`\n=== ${target === 'cjs' ? 'dist/build.cjs (CommonJS)' : 'dist/build.mjs (ESM)'} ===\n`);
  const result = spawnSync(process.execPath, ['--test', ...patterns], {
    cwd: rootDir,
    stdio: 'inherit',
    env: {...process.env, SWEET_TARGET: target},
  });
  if (result.status !== 0)
    failed = true;
}
process.exit(failed ? 1 : 0);
