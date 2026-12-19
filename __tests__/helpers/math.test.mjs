import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers} = await loadSweet();
const {math} = helpers;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...math});
const render = (template, context = {}) => hbs.compile(template)(context);

test('add sums numbers and numeric strings', () => {
  assert.equal(math.add(1, 2), 3);
  assert.equal(math.add('1.5', '2'), 3.5);
  assert.equal(math.add(-1, 1), 0);
  assert.equal(math.add('', 5), 5);
});

test('add returns NaN for non-numeric strings', () => {
  assert.ok(Number.isNaN(math.add('abc', 1)));
});

test('sub subtracts the second value from the first', () => {
  assert.equal(math.sub(5, 2), 3);
  assert.equal(math.sub('10', '2.5'), 7.5);
  assert.equal(math.sub(2, 5), -3);
});

test('multiply multiplies numbers and numeric strings', () => {
  assert.equal(math.multiply(5, 100), 500);
  assert.equal(math.multiply('3', '0.5'), 1.5);
  assert.equal(math.multiply(-2, 3), -6);
  assert.equal(math.multiply(7, 0), 0);
});

test('divide divides the first value by the second', () => {
  assert.equal(math.divide(10, 2), 5);
  assert.equal(math.divide('7', '2'), 3.5);
});

test('divide by zero follows JavaScript semantics', () => {
  assert.equal(math.divide(1, 0), Infinity);
  assert.equal(math.divide(-1, 0), -Infinity);
  assert.ok(Number.isNaN(math.divide(0, 0)));
});

test('ceil rounds up', () => {
  assert.equal(math.ceil(5.1), 6);
  assert.equal(math.ceil('5.1'), 6);
  assert.equal(math.ceil(5), 5);
  assert.equal(math.ceil(-5.9), -5);
});

test('floor rounds down', () => {
  assert.equal(math.floor(5.9), 5);
  assert.equal(math.floor('5.9'), 5);
  assert.equal(math.floor(-5.1), -6);
});

test('abs returns the absolute value', () => {
  assert.equal(math.abs(-5.6), 5.6);
  assert.equal(math.abs('-3'), 3);
  assert.equal(math.abs(4), 4);
  assert.equal(math.abs(0), 0);
});

test('math helpers render in templates', () => {
  assert.equal(render('{{add price tax}}', {price: 10, tax: 5}), '15');
  assert.equal(render('{{sub 5 2}}'), '3');
  assert.equal(render('{{multiply quantity unitPrice}}', {quantity: 5, unitPrice: 100}), '500');
  assert.equal(render('{{divide 10 2}}'), '5');
  assert.equal(render('{{ceil 5.1}}'), '6');
  assert.equal(render('{{floor 5.9}}'), '5');
  assert.equal(render('{{abs -5.6}}'), '5.6');
});

test('math helpers compose as subexpressions', () => {
  assert.equal(render('{{multiply (add a b) 2}}', {a: '1', b: '2'}), '6');
  assert.equal(render('{{ceil (divide 7 2)}}'), '4');
});
