import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

const regularFunction = function() {};
const arrowFunction = () => {};
const asyncFunction = async function() {};
const asyncArrowFunction = async () => {};

test('isArray returns true for arrays', () => {
  assert.equal(utils.isArray([]), true);
  assert.equal(utils.isArray([1, 2, 3]), true);
  assert.equal(utils.isArray(new Array(3)), true);
});

test('isArray returns false for array-like objects and other values', () => {
  assert.equal(utils.isArray({0: 'a', 1: 'b', length: 2}), false);
  assert.equal(utils.isArray('hello'), false);
  assert.equal(utils.isArray(new Uint8Array(2)), false);
  assert.equal(utils.isArray(new Set([1])), false);
  assert.equal(utils.isArray(null), false);
  assert.equal(utils.isArray(undefined), false);
  assert.equal(utils.isArray(0), false);
});

test('isAsyncFunction returns true for async functions', () => {
  assert.equal(utils.isAsyncFunction(asyncFunction), true);
  assert.equal(utils.isAsyncFunction(asyncArrowFunction), true);
});

test('isAsyncFunction returns false for regular functions and objects', () => {
  assert.equal(utils.isAsyncFunction(regularFunction), false);
  assert.equal(utils.isAsyncFunction(arrowFunction), false);
  assert.equal(utils.isAsyncFunction(function* () {}), false);
  assert.equal(utils.isAsyncFunction({}), false);
  assert.equal(utils.isAsyncFunction([]), false);
});

test('isAsyncFunction returns a falsy value for empty and nullish input', () => {
  assert.ok(!utils.isAsyncFunction(''));
  assert.ok(!utils.isAsyncFunction(0));
  assert.ok(!utils.isAsyncFunction(null));
  assert.ok(!utils.isAsyncFunction(undefined));
});

test('isAsyncFunction returns the boolean false for empty and nullish input', () => {
  assert.equal(utils.isAsyncFunction(''), false);
  assert.equal(utils.isAsyncFunction(0), false);
  assert.equal(utils.isAsyncFunction(null), false);
  assert.equal(utils.isAsyncFunction(undefined), false);
});

test('isFunction returns true for regular, arrow, async functions and classes', () => {
  assert.equal(utils.isFunction(regularFunction), true);
  assert.equal(utils.isFunction(arrowFunction), true);
  assert.equal(utils.isFunction(asyncFunction), true);
  assert.equal(utils.isFunction(asyncArrowFunction), true);
  assert.equal(utils.isFunction(class {}), true);
  assert.equal(utils.isFunction(regularFunction.bind(null)), true);
});

test('isFunction returns false for non-function values', () => {
  assert.equal(utils.isFunction({}), false);
  assert.equal(utils.isFunction([]), false);
  assert.equal(utils.isFunction('function'), false);
  assert.equal(utils.isFunction(1), false);
  assert.ok(!utils.isFunction(''));
  assert.ok(!utils.isFunction(null));
  assert.ok(!utils.isFunction(undefined));
});

test('isFunction returns the boolean false for empty and nullish input', () => {
  assert.equal(utils.isFunction(''), false);
  assert.equal(utils.isFunction(0), false);
  assert.equal(utils.isFunction(null), false);
  assert.equal(utils.isFunction(undefined), false);
});

test('isFunction returns true for generator functions', () => {
  assert.equal(utils.isFunction(function* () {}), true);
  assert.equal(utils.isFunction(async function* () {}), true);
});

test('isObject returns true for plain objects', () => {
  assert.equal(utils.isObject({}), true);
  assert.equal(utils.isObject({a: 1}), true);
  assert.equal(utils.isObject(Object.create(null)), true);
});

test('isObject returns false for arrays, null, undefined and primitives', () => {
  assert.equal(utils.isObject([]), false);
  assert.equal(utils.isObject(null), false);
  assert.equal(utils.isObject(undefined), false);
  assert.equal(utils.isObject('string'), false);
  assert.equal(utils.isObject(1), false);
  assert.equal(utils.isObject(true), false);
  assert.equal(utils.isObject(arrowFunction), false);
});

test('isObject returns false for class instances such as Date and Map', () => {
  assert.equal(utils.isObject(new Date()), false);
  assert.equal(utils.isObject(new Map()), false);
});

test('isString returns true for non-empty strings', () => {
  assert.equal(utils.isString('hello'), true);
  assert.equal(utils.isString(' '), true);
  assert.equal(utils.isString('0'), true);
});

test('isString returns false for the empty string and non-strings', () => {
  assert.equal(utils.isString(''), false);
  assert.equal(utils.isString(123), false);
  assert.equal(utils.isString(null), false);
  assert.equal(utils.isString(undefined), false);
  assert.equal(utils.isString(['a']), false);
  assert.equal(utils.isString(new String('boxed')), false);
});
