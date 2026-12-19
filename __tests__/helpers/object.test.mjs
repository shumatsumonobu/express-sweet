import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {object}} = await loadSweet();
const {jsonStringify, jsonParse} = object;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...object});
const render = (template, context = {}) => hbs.compile(template)(context);

test('jsonStringify serializes without indentation by default', () => {
  assert.equal(jsonStringify({a: 1, b: [1, 'x']}), '{"a":1,"b":[1,"x"]}');
});

test('jsonStringify indents with a number of spaces', () => {
  assert.equal(jsonStringify({a: 1}, 2), '{\n  "a": 1\n}');
});

test('jsonStringify indents with a string', () => {
  assert.equal(jsonStringify({a: 1}, '\t'), '{\n\t"a": 1\n}');
});

test('jsonStringify serializes primitives', () => {
  assert.equal(jsonStringify('str'), '"str"');
  assert.equal(jsonStringify(1), '1');
  assert.equal(jsonStringify(null), 'null');
  assert.equal(jsonStringify(true), 'true');
});

test('jsonStringify returns undefined for undefined', () => {
  assert.equal(jsonStringify(undefined), undefined);
});

test('jsonParse parses objects, arrays and primitives', () => {
  assert.deepEqual(jsonParse('{"name":"x","n":[1,2]}'), {name: 'x', n: [1, 2]});
  assert.deepEqual(jsonParse('[1,2]'), [1, 2]);
  assert.equal(jsonParse('42'), 42);
  assert.equal(jsonParse('null'), null);
});

test('jsonParse throws on invalid JSON', () => {
  assert.throws(() => jsonParse('{bad'), SyntaxError);
});

test('jsonParse and jsonStringify round-trip', () => {
  const value = {a: [1, {b: 'c'}], d: null};
  assert.deepEqual(jsonParse(jsonStringify(value)), value);
});

test('jsonStringify renders unescaped JSON with triple braces', () => {
  assert.equal(render('<script>var c = {{{jsonStringify config}}};</script>', {config: {a: '<b>'}}),
    '<script>var c = {"a":"<b>"};</script>');
});

test('jsonStringify ignores the Handlebars options object when indent is omitted', () => {
  assert.equal(render('{{{jsonStringify data}}}', {data: {a: 1}}), '{"a":1}');
});

test('jsonStringify pretty-prints in a template', () => {
  assert.equal(render('{{{jsonStringify data 2}}}', {data: {a: 1}}), '{\n  "a": 1\n}');
});

test('jsonParse works with the with block helper', () => {
  assert.equal(render('{{#with (jsonParse s)}}<p>{{this.name}}</p>{{/with}}', {s: '{"name":"Alice"}'}), '<p>Alice</p>');
});
