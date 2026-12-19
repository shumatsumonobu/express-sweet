import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {array}} = await loadSweet();
const {findObjectInArray} = array;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...array});
const render = (template, context = {}) => hbs.compile(template)(context);

const categories = [
  {id: 1, name: 'Books'},
  {id: 2, name: 'Music'},
  {id: 2, name: 'Duplicate'},
];

test('findObjectInArray returns the first object whose field matches', () => {
  assert.equal(findObjectInArray(categories, 'id', 1), categories[0]);
  assert.equal(findObjectInArray(categories, 'id', 2), categories[1]);
  assert.equal(findObjectInArray(categories, 'name', 'Duplicate'), categories[2]);
});

test('findObjectInArray uses strict equality', () => {
  assert.equal(findObjectInArray(categories, 'id', '1'), null);
});

test('findObjectInArray returns null when nothing matches', () => {
  assert.equal(findObjectInArray(categories, 'id', 99), null);
  assert.equal(findObjectInArray(categories, 'missing', 1), null);
  assert.equal(findObjectInArray([], 'id', 1), null);
});

test('findObjectInArray returns null for invalid parameters', () => {
  assert.equal(findObjectInArray(undefined, 'id', 1), null);
  assert.equal(findObjectInArray(null, 'id', 1), null);
  assert.equal(findObjectInArray(categories, '', 1), null);
  assert.equal(findObjectInArray(categories, undefined, 1), null);
  assert.equal(findObjectInArray(categories, 'id', undefined), null);
});

test('findObjectInArray matches null and falsy field values', () => {
  const rows = [{v: 1}, {v: 0}, {v: null}, {v: ''}, {v: false}];
  assert.equal(findObjectInArray(rows, 'v', 0), rows[1]);
  assert.equal(findObjectInArray(rows, 'v', null), rows[2]);
  assert.equal(findObjectInArray(rows, 'v', ''), rows[3]);
  assert.equal(findObjectInArray(rows, 'v', false), rows[4]);
});

test('findObjectInArray works with lookup in a template', () => {
  const out = render("{{lookup (findObjectInArray categories 'id' categoryId) 'name'}}", {categories, categoryId: 2});
  assert.equal(out, 'Music');
});

test('findObjectInArray renders nothing through lookup when not found', () => {
  const out = render("[{{lookup (findObjectInArray categories 'id' categoryId) 'name'}}]", {categories, categoryId: 99});
  assert.equal(out, '[]');
});

test('findObjectInArray cross-references parent data inside each', () => {
  const users = [{id: 10, name: 'Alice'}, {id: 20, name: 'Bob'}];
  const orders = [{userId: 20}, {userId: 10}, {userId: 30}];
  const out = render("{{#each orders}}[{{lookup (findObjectInArray ../users 'id' this.userId) 'name'}}]{{/each}}", {users, orders});
  assert.equal(out, '[Bob][Alice][]');
});
