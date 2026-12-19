import {test, describe} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {string}} = await loadSweet();
const {replace, split, formatBytes} = string;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...string});
const render = (template, context = {}) => hbs.compile(template)(context);

describe('replace', () => {
  test('replaces the first occurrence only', () => {
    assert.equal(replace('Hello, world!', 'world', 'World'), 'Hello, World!');
    assert.equal(replace('a-b-a', 'a', 'x'), 'x-b-a');
  });

  test('returns the original string when there is no match', () => {
    assert.equal(replace('abc', 'z', 'y'), 'abc');
  });

  test('treats the search string literally, not as a regular expression', () => {
    assert.equal(replace('a.b', '.', '-'), 'a-b');
    assert.equal(replace('xyz', '.', '-'), 'xyz');
  });

  test('replaces with an empty string', () => {
    assert.equal(replace('abc', 'b', ''), 'ac');
  });

  test('renders in a template', () => {
    assert.equal(render("{{replace 'Hello, world!' 'world' 'World'}}"), 'Hello, World!');
    assert.equal(render("{{replace title 'old' 'new'}}", {title: 'old and old'}), 'new and old');
  });
});

describe('split', () => {
  test('splits by the given separator', () => {
    assert.deepEqual(split('red,green,blue', ','), ['red', 'green', 'blue']);
    assert.deepEqual(split('a|b', '|'), ['a', 'b']);
    assert.deepEqual(split('a::b', '::'), ['a', 'b']);
  });

  test('defaults the separator to a comma', () => {
    assert.deepEqual(split('a,b'), ['a', 'b']);
    assert.deepEqual(split('a,b', ''), ['a', 'b']);
    assert.deepEqual(split('a,b', null), ['a', 'b']);
  });

  test('keeps empty segments', () => {
    assert.deepEqual(split('a,,b,', ','), ['a', '', 'b', '']);
  });

  test('returns a one-element array when the separator is absent', () => {
    assert.deepEqual(split('abc', ','), ['abc']);
  });

  test('returns an empty array for non-strings and the empty string', () => {
    assert.deepEqual(split(undefined, ','), []);
    assert.deepEqual(split(null, ','), []);
    assert.deepEqual(split(123, ','), []);
    assert.deepEqual(split(['a'], ','), []);
    assert.deepEqual(split('', ','), []);
  });

  test('iterates with each in a template', () => {
    assert.equal(render('{{#each (split "red,green,blue" ",")}}<span>{{this}}</span>{{/each}}'),
      '<span>red</span><span>green</span><span>blue</span>');
    assert.equal(render("{{#each (split tags '|')}}[{{this}}]{{/each}}", {tags: 'x|y'}), '[x][y]');
  });

  test('defaults to a comma when the separator is omitted in a template', () => {
    assert.equal(render('{{#each (split tags)}}[{{this}}]{{/each}}', {tags: 'x,y'}), '[x][y]');
  });

  test('renders nothing for a missing value in a template', () => {
    assert.equal(render('{{#each (split tags)}}[{{this}}]{{else}}none{{/each}}', {}), 'none');
  });
});

describe('formatBytes', () => {
  test('returns 0Bytes for zero, negative and non-numeric input', () => {
    assert.equal(formatBytes(0), '0Bytes');
    assert.equal(formatBytes(-5), '0Bytes');
    assert.equal(formatBytes(NaN), '0Bytes');
    assert.equal(formatBytes(undefined), '0Bytes');
    assert.equal(formatBytes(null), '0Bytes');
  });

  test('formats byte counts below 1KB in Bytes', () => {
    assert.equal(formatBytes(1), '1Bytes');
    assert.equal(formatBytes(1023), '1023Bytes');
  });

  test('picks the largest whole unit', () => {
    const units = ['KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    units.forEach((unit, i) => assert.equal(formatBytes(1024 ** (i + 1)), `1${unit}`));
  });

  test('rounds to zero decimals by default', () => {
    assert.equal(formatBytes(1234), '1KB');
    assert.equal(formatBytes(1536), '2KB');
  });

  test('rounds to the given number of decimals and drops trailing zeros', () => {
    assert.equal(formatBytes(1234, 2), '1.21KB');
    assert.equal(formatBytes(1536, 1), '1.5KB');
    assert.equal(formatBytes(1536, 3), '1.5KB');
    assert.equal(formatBytes(1024, 2), '1KB');
  });

  test('treats negative decimals as zero', () => {
    assert.equal(formatBytes(1234, -1), '1KB');
  });

  test('accepts a numeric string', () => {
    assert.equal(formatBytes('2048'), '2KB');
  });

  test('renders in a template with and without decimals', () => {
    assert.equal(render('{{formatBytes 1024}}'), '1KB');
    assert.equal(render('{{formatBytes 1234 2}}'), '1.21KB');
    assert.equal(render('{{formatBytes 0}}'), '0Bytes');
    assert.equal(render('{{formatBytes size 1}}', {size: 1572864}), '1.5MB');
  });

  test('formats fractional byte counts below 1 in Bytes', () => {
    assert.match(formatBytes(0.5), /Bytes$/);
  });

  test('keeps YB as the unit for values of 1024 YB and above', () => {
    assert.match(formatBytes(1024 ** 9), /YB$/);
  });
});
