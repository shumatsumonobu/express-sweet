import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('views-custom');
const app = await startApp();
after(() => app.close());

test('views_dir, default_layout, partials_dir and extension from config/view.js are used', async () => {
  const res = await fetch(`${app.url}/custom`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '<main-layout>AB|from-async-hook</main-layout>');
});

test('the layout option resolves against layouts_dir with the configured extension', async () => {
  const res = await fetch(`${app.url}/custom/other`);
  assert.equal(await res.text(), '<other-layout>AB|from-async-hook</other-layout>');
});

test('an async beforeRender is awaited before the route runs', async () => {
  const res = await fetch(`${app.url}/custom`);
  assert.match(await res.text(), /from-async-hook/);
});

test('an error thrown by an async beforeRender results in 500', async () => {
  const res = await fetch(`${app.url}/custom?fail=1`);
  assert.equal(res.status, 500);
});
