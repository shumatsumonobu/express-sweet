import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {layouts}} = await loadSweet();

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...layouts});

// Renders a page, then a layout with the same context plus the page as body,
// the way express-handlebars does.
function renderWithLayout(page, layout, context = {}) {
  const body = hbs.compile(page)(context);
  return hbs.compile(layout)({...context, body});
}

const LAYOUT = '<head>{{{block "pageStyles"}}}</head><body>{{{body}}}{{{block "pageScripts"}}}</body>';

test('exports block and contentFor only', () => {
  assert.deepEqual(Object.keys(layouts).sort(), ['block', 'contentFor']);
});

test('contentFor renders nothing in place', () => {
  assert.equal(hbs.compile('a{{#contentFor "x"}}hidden{{/contentFor}}b')({}), 'ab');
});

test('contentFor stores rendered content in blockCache on the context', () => {
  const context = {name: 'World'};
  hbs.compile('{{#contentFor "greeting"}}Hello {{name}}{{/contentFor}}')(context);
  assert.deepEqual(context.blockCache, {greeting: ['Hello World']});
});

test('block outputs content injected by contentFor', () => {
  const page = '{{#contentFor "pageStyles"}}<link rel="stylesheet" href="/css/home.css">{{/contentFor}}'
    + '{{#contentFor "pageScripts"}}<script src="/js/home.js"></script>{{/contentFor}}<h1>Welcome</h1>';
  assert.equal(renderWithLayout(page, LAYOUT),
    '<head><link rel="stylesheet" href="/css/home.css"></head>'
    + '<body><h1>Welcome</h1><script src="/js/home.js"></script></body>');
});

test('multiple contentFor calls with the same name are joined with newlines', () => {
  const page = '{{#contentFor "pageScripts"}}<script src="/a.js"></script>{{/contentFor}}'
    + '{{#contentFor "pageScripts"}}<script src="/b.js"></script>{{/contentFor}}P';
  assert.equal(renderWithLayout(page, '{{{block "pageScripts"}}}'),
    '<script src="/a.js"></script>\n<script src="/b.js"></script>');
});

test('contentFor bodies can use the page context', () => {
  const page = '{{#contentFor "title"}}{{site}} - {{page}}{{/contentFor}}';
  assert.equal(renderWithLayout(page, '<title>{{{block "title"}}}</title>', {site: 'Sweet', page: 'Home'}),
    '<title>Sweet - Home</title>');
});

test('block content is escaped with double braces', () => {
  const page = '{{#contentFor "x"}}<b>{{/contentFor}}';
  assert.equal(renderWithLayout(page, '{{block "x"}}'), '&lt;b&gt;');
});

test('block renders nothing for a name that received no content', () => {
  const page = '{{#contentFor "pageStyles"}}S{{/contentFor}}';
  assert.equal(renderWithLayout(page, LAYOUT), '<head>S</head><body></body>');
});

test('block falls back to its default content when nothing was injected', () => {
  const page = '{{#contentFor "other"}}O{{/contentFor}}';
  assert.equal(renderWithLayout(page, '{{#block "sidebar"}}default sidebar{{/block}}'), 'default sidebar');
});

test('block prefers injected content over its default content', () => {
  const page = '{{#contentFor "sidebar"}}custom{{/contentFor}}';
  assert.equal(renderWithLayout(page, '{{#block "sidebar"}}default sidebar{{/block}}'), 'custom');
});

test('contentFor inside a partial reaches the layout', () => {
  const local = requireFromRoot('handlebars').create();
  local.registerHelper({...layouts});
  local.registerPartial('scripts', '{{#contentFor "pageScripts"}}<script src="/p.js"></script>{{/contentFor}}');
  const context = {};
  const body = local.compile('{{> scripts}}P')(context);
  assert.equal(local.compile(LAYOUT)({...context, body}), '<head></head><body>P<script src="/p.js"></script></body>');
});

test('block renders nothing when the page uses no contentFor at all', () => {
  assert.equal(renderWithLayout('<h1>Plain</h1>', LAYOUT), '<head></head><body><h1>Plain</h1></body>');
});

test('block falls back to its default content when the page uses no contentFor at all', () => {
  assert.equal(renderWithLayout('P', '{{#block "sidebar"}}default{{/block}}'), 'default');
});
