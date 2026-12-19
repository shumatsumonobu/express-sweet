import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {loadSweet, useFixture} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

test('returns the defaults when config/view.js does not exist', async () => {
  const dir = useFixture('utils-empty');
  const config = await utils.loadViewConfig();
  assert.equal(config.views_dir, path.join(dir, 'views'));
  assert.equal(config.partials_dir, path.join(dir, 'views/partials'));
  assert.equal(config.layouts_dir, path.join(dir, 'views/layout'));
  assert.equal(config.default_layout, path.join(dir, 'views/layout/default.hbs'));
  assert.equal(config.extension, '.hbs');
});

test('the default beforeRender is a synchronous no-op', async () => {
  useFixture('utils-empty');
  const {beforeRender} = await utils.loadViewConfig();
  assert.equal(typeof beforeRender, 'function');
  assert.equal(utils.isAsyncFunction(beforeRender), false);
  const res = {locals: {}};
  assert.equal(beforeRender({}, res), undefined);
  assert.deepEqual(res.locals, {});
});

test('user values override every default', async () => {
  useFixture('utils-full');
  const config = await utils.loadViewConfig();
  assert.equal(config.views_dir, '/srv/app/templates');
  assert.deepEqual(config.partials_dir, ['/srv/app/templates/partials', '/srv/app/shared/partials']);
  assert.equal(config.layouts_dir, '/srv/app/templates/layouts');
  assert.equal(config.default_layout, '/srv/app/templates/layouts/main.handlebars');
  assert.equal(config.extension, '.handlebars');
  assert.equal(utils.isAsyncFunction(config.beforeRender), true);
  const res = {locals: {}};
  await config.beforeRender({}, res);
  assert.deepEqual(res.locals, {siteName: 'Sweet'});
});

test('a partial config keeps the defaults for options it does not set', async () => {
  const dir = useFixture('utils-partial');
  const config = await utils.loadViewConfig();
  assert.equal(config.extension, '.html');
  assert.equal(config.views_dir, path.join(dir, 'views'));
  assert.equal(config.partials_dir, path.join(dir, 'views/partials'));
  assert.equal(config.layouts_dir, path.join(dir, 'views/layout'));
  assert.equal(config.default_layout, path.join(dir, 'views/layout/default.hbs'));
  assert.equal(typeof config.beforeRender, 'function');
});
