import {test, describe, before, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {html}} = await loadSweet();
const {cacheBusting, stripTags} = html;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...html});
const render = (template, context = {}) => hbs.compile(template)(context);

describe('cacheBusting', () => {
  // cacheBusting looks up files under process.cwd()/public, so each run gets a
  // temporary app directory with a file whose mtime is fixed.
  const MTIME = new Date(Date.UTC(2021, 4, 9, 2, 12, 20, 463));
  const STAMP = MTIME.getTime();
  let dir;
  let originalCwd;

  before(() => {
    originalCwd = process.cwd();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sweet-helpers-cache-busting-'));
    fs.mkdirSync(path.join(dir, 'public/assets'), {recursive: true});
    const file = path.join(dir, 'public/assets/style.css');
    fs.writeFileSync(file, 'body{}');
    fs.utimesSync(file, MTIME, MTIME);
    process.chdir(dir);
  });

  after(() => {
    process.chdir(originalCwd);
    fs.rmSync(dir, {recursive: true, force: true});
  });

  test('appends the file modification time as a query string', () => {
    assert.equal(cacheBusting('/assets/style.css'), `/assets/style.css?${STAMP}`);
  });

  test('adds a leading slash to a path without one', () => {
    assert.equal(cacheBusting('assets/style.css'), `/assets/style.css?${STAMP}`);
  });

  test('prepends the base URL', () => {
    assert.equal(cacheBusting('/assets/style.css', '//cdn.example.com'), `//cdn.example.com/assets/style.css?${STAMP}`);
  });

  test('strips a trailing slash from the base URL', () => {
    assert.equal(cacheBusting('/assets/style.css', 'https://cdn.example.com/'), `https://cdn.example.com/assets/style.css?${STAMP}`);
  });

  test('ignores an empty base URL', () => {
    assert.equal(cacheBusting('/assets/style.css', ''), `/assets/style.css?${STAMP}`);
  });

  test('changes the query string when the file changes', () => {
    const file = path.join(dir, 'public/assets/app.js');
    fs.writeFileSync(file, '1');
    fs.utimesSync(file, MTIME, MTIME);
    const first = cacheBusting('/assets/app.js');
    const later = new Date(STAMP + 60_000);
    fs.utimesSync(file, later, later);
    const second = cacheBusting('/assets/app.js');
    assert.equal(first, `/assets/app.js?${STAMP}`);
    assert.equal(second, `/assets/app.js?${later.getTime()}`);
  });

  test('returns the path unchanged when the file does not exist', () => {
    assert.equal(cacheBusting('/assets/missing.css'), '/assets/missing.css');
    assert.equal(cacheBusting('/assets/missing.css', '//cdn.example.com'), '/assets/missing.css');
  });

  test('renders with a base URL in a template', () => {
    assert.equal(render("<link href=\"{{cacheBusting '/assets/style.css' '//cdn.example.com'}}\">"),
      `<link href="//cdn.example.com/assets/style.css?${STAMP}">`);
  });

  test('renders a missing file unchanged in a template', () => {
    assert.equal(render("{{cacheBusting '/assets/missing.css'}}"), '/assets/missing.css');
  });

  test('renders without a base URL in a template', () => {
    assert.equal(render("{{cacheBusting '/assets/style.css'}}"), `/assets/style.css?${STAMP}`);
  });
});

describe('stripTags', () => {
  const source = '<p>lorem ipsum <strong>dolor</strong> <em>sit</em> amet</p>';

  test('removes all tags by default', () => {
    assert.equal(stripTags(source), 'lorem ipsum dolor sit amet');
  });

  test('keeps tags given as a string allowlist', () => {
    assert.equal(stripTags(source, '<strong>'), 'lorem ipsum <strong>dolor</strong> sit amet');
    assert.equal(stripTags(source, '<strong><em>'), 'lorem ipsum <strong>dolor</strong> <em>sit</em> amet');
  });

  test('keeps tags given as an array allowlist', () => {
    assert.equal(stripTags(source, ['strong', 'em']), 'lorem ipsum <strong>dolor</strong> <em>sit</em> amet');
  });

  test('inserts the replacement string in place of removed tags', () => {
    assert.equal(stripTags(source, [], '*'), '*lorem ipsum *dolor* *sit* amet*');
    assert.equal(stripTags(source, '<strong>', ' '), ' lorem ipsum <strong>dolor</strong>  sit  amet ');
  });

  test('removes self-closing and attribute-bearing tags', () => {
    assert.equal(stripTags('a<br/>b<img src="x.png" alt="<y>">c<a href="#" class="z">d</a>'), 'abcd');
  });

  test('removes HTML comments', () => {
    assert.equal(stripTags('a<!-- note -->b'), 'ab');
  });

  test('returns plain text and the empty string unchanged', () => {
    assert.equal(stripTags('no tags here'), 'no tags here');
    assert.equal(stripTags(''), '');
  });

  test('removes all tags in a template', () => {
    assert.equal(render("{{{stripTags '<p>Hello <strong>world</strong></p>'}}}"), 'Hello world');
    assert.equal(render('{{{stripTags content}}}', {content: source}), 'lorem ipsum dolor sit amet');
  });

  test('applies a replacement with an empty allowlist in a template', () => {
    assert.equal(render("{{{stripTags '<p>Hello</p>' [] '*'}}}"), '*Hello*');
  });

  test('keeps allowlisted tags and an explicit empty replacement in a template', () => {
    assert.equal(render("{{{stripTags content '<strong>' ''}}}", {content: source}), 'lorem ipsum <strong>dolor</strong> sit amet');
  });

  test('escapes the result with double braces', () => {
    assert.equal(render("{{stripTags '<p>a &amp; b</p>'}}"), 'a &amp;amp; b');
  });

  test('keeps allowlisted tags when the replacement is omitted in a template', () => {
    assert.equal(render("{{{stripTags '<p>Hello <strong>world</strong></p>' '<strong>'}}}"), 'Hello <strong>world</strong>');
  });
});
