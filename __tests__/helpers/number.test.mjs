import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {number}} = await loadSweet();
const {number2locale} = number;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...number});
const render = (template, context = {}) => hbs.compile(template)(context);

test('number2locale formats with the given locale', () => {
  assert.equal(number2locale(123456.789, 'en-US'), '123,456.789');
  assert.equal(number2locale(123456.789, 'de-DE'), '123.456,789');
  assert.equal(number2locale(1234.5, 'ja-JP'), '1,234.5');
});

test('number2locale converts numeric strings', () => {
  assert.equal(number2locale('1000', 'en-US'), '1,000');
  assert.equal(number2locale('-1234.5', 'en-US'), '-1,234.5');
});

test('number2locale uses the runtime default locale when none is given', () => {
  assert.equal(number2locale(1234567), (1234567).toLocaleString());
});

test('number2locale formats zero and small numbers without separators', () => {
  assert.equal(number2locale(0, 'en-US'), '0');
  assert.equal(number2locale(999, 'en-US'), '999');
});

test('number2locale returns NaN for a non-numeric string', () => {
  assert.equal(number2locale('abc', 'en-US'), 'NaN');
});

test('number2locale renders in templates with and without a locale', () => {
  assert.equal(render('{{number2locale 123456.789}}'), (123456.789).toLocaleString());
  assert.equal(render("{{number2locale price 'en-US'}}", {price: 1000}), '1,000');
  assert.equal(render("{{number2locale amount 'de-DE'}}", {amount: '123456.789'}), '123.456,789');
});

test('number2locale rejects an invalid locale tag', () => {
  assert.throws(() => number2locale(1, 'not a locale!'), RangeError);
});
