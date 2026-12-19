import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {useFixtureCopy, startApp} from '../lib/sweet.mjs';

// A copy, because one test rewrites a template.
const fixture = useFixtureCopy('views-basic');
const app = await startApp();
after(async () => {
  await app.close();
  fixture.cleanup();
});

const text = async pathname => {
  const res = await fetch(`${app.url}${pathname}`);
  return {status: res.status, body: await res.text(), type: res.headers.get('content-type')};
};

test('a view is rendered inside views/layout/default.hbs by default', async () => {
  const res = await text('/page');
  assert.equal(res.status, 200);
  assert.match(res.type, /text\/html/);
  assert.equal(res.body, '<default title="Home" site="Sweet Site">Hi Alice</default>');
});

test('the layout option picks another layout from views/layout', async () => {
  assert.equal((await text('/page/alt')).body, '<alt>Hi Bob</alt>');
});

test('layout: false renders the view without a layout', async () => {
  assert.equal((await text('/page/no-layout')).body, 'Hi Carol');
});

test('partials in views/partials are available, including subdirectories', async () => {
  assert.equal((await text('/page/list')).body, 'item:a;item:b;');
});

test('built-in helpers are registered', async () => {
  assert.equal((await text('/page/helpers')).body, 'eq-ok 3');
});

test('contentFor fills a block in the layout', async () => {
  assert.equal((await text('/page/blocks')).body, '<head><link href="/page.css"></head><main>blocks</main>');
});

test('a block in the layout renders empty when the view has no contentFor', async () => {
    const res = await text('/page/no-blocks');
    assert.equal(res.status, 200);
    assert.equal(res.body, '<head></head><main>no blocks</main>');
  });

test('a sync beforeRender sets locals from the request', async () => {
  assert.equal((await text('/page/query?q=hello')).body, 'q=hello');
});

test('templates are not cached between requests', async () => {
  assert.equal((await text('/page/dynamic')).body, 'version 1');
  fs.writeFileSync(path.join(fixture.dir, 'views/dynamic.hbs'), 'version 2');
  assert.equal((await text('/page/dynamic')).body, 'version 2');
});

test('rendering a missing view results in 500', async () => {
  assert.equal((await text('/page/missing')).status, 500);
});
