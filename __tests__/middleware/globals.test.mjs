import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {useFixture, fixturesDir, loadSweet} from '../lib/sweet.mjs';

const dir = useFixture('minimal');
const sweet = await loadSweet();

test('globals() sets global.APP_DIR to the current working directory', () => {
  sweet.middleware.globals();
  assert.equal(global.APP_DIR, dir);
});

test('globals() follows a change of the working directory', () => {
  const other = fs.mkdtempSync(path.join(os.tmpdir(), 'sweet-globals-'));
  after(() => {
    process.chdir(path.join(fixturesDir, 'minimal'));
    fs.rmSync(other, {recursive: true, force: true});
  });
  process.chdir(other);
  sweet.middleware.globals();
  assert.equal(global.APP_DIR, process.cwd());
});
