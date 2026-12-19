// Fix the time zone before anything creates a Date, so local-time parsing and
// formatting give the same result on every machine.
process.env.TZ = 'UTC';

import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {date}} = await loadSweet();
const {formatDate} = date;

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...date});
const render = (template, context = {}) => hbs.compile(template)(context);

const FIXED_NOW = Date.UTC(2030, 5, 7, 8, 9, 10);

function withFixedNow(fn) {
  mock.timers.enable({apis: ['Date'], now: FIXED_NOW});
  try {
    return fn();
  } finally {
    mock.timers.reset();
  }
}

test('formatDate formats an ISO date string', () => {
  assert.equal(formatDate('YYYY/MM/DD', '2024-01-15'), '2024/01/15');
  assert.equal(formatDate('YYYY-MM-DD HH:mm:ss', '2024-01-15T10:30:45Z'), '2024-01-15 10:30:45');
});

test('formatDate accepts Date objects and timestamps', () => {
  assert.equal(formatDate('YYYY-MM-DD', new Date(Date.UTC(2024, 2, 1))), '2024-03-01');
  assert.equal(formatDate('YYYY-MM-DD', Date.UTC(2024, 11, 31)), '2024-12-31');
});

test('formatDate supports English month and weekday names', () => {
  assert.equal(formatDate('MMMM D, YYYY', '2024-01-15', 'en'), 'January 15, 2024');
  assert.equal(formatDate('ddd, MMM D', '2024-01-15'), 'Mon, Jan 15');
});

test('formatDate keeps literal characters in the format', () => {
  assert.equal(formatDate('YYYY年M月D日', '2024-01-15', 'ja'), '2024年1月15日');
  assert.equal(formatDate('[Today is] dddd', '2024-01-15'), 'Today is Monday');
});

test('formatDate uses the current date when the date is omitted', () => {
  withFixedNow(() => {
    assert.equal(formatDate('YYYY-MM-DD HH:mm:ss'), '2030-06-07 08:09:10');
    assert.equal(formatDate('YYYY-MM-DD', ''), '2030-06-07');
    assert.equal(formatDate('YYYY-MM-DD', null), '2030-06-07');
  });
});

test('formatDate falls back to the ISO 8601 default when the format is not a string', () => {
  assert.equal(formatDate(undefined, '2024-01-15'), '2024-01-15T00:00:00+00:00');
  assert.equal(formatDate('', '2024-01-15'), '2024-01-15T00:00:00+00:00');
});

test('formatDate returns "Invalid date" for an unparseable date', () => {
  assert.equal(formatDate('YYYY', '2024-13-45'), 'Invalid date');
});

test('formatDate renders in templates', () => {
  assert.equal(render("{{formatDate 'YYYY/MM/DD' createdAt}}", {createdAt: '2024-01-15'}), '2024/01/15');
  assert.equal(render("{{formatDate 'MMMM D, YYYY' createdAt 'en'}}", {createdAt: '2024-01-15'}), 'January 15, 2024');
  assert.equal(render("{{formatDate 'YYYY年M月D日' createdAt 'ja'}}", {createdAt: '2024-01-15'}), '2024年1月15日');
  assert.equal(render("{{formatDate 'YYYY-MM-DD' createdAt}}", {createdAt: new Date(Date.UTC(2024, 6, 4))}), '2024-07-04');
});

test('formatDate renders the current date in a template when the date is omitted', () => {
  withFixedNow(() => {
    assert.equal(render("{{formatDate 'YYYY-MM-DD'}}"), '2030-06-07');
    assert.equal(render("{{formatDate 'YYYY-MM-DD' missing}}"), '2030-06-07');
  });
});

test('formatDate applies a non-English locale', () => {
  assert.equal(formatDate('MMMM dddd', '2024-01-15', 'ja'), '1月 月曜日');
});

test('formatDate applies a locale from an array of locales', () => {
  assert.equal(formatDate('MMMM', '2024-01-15', ['xx', 'fr']), 'janvier');
});

test('formatDate treats the epoch timestamp 0 as a date, not as omitted', () => {
  withFixedNow(() => {
    assert.equal(formatDate('YYYY-MM-DD', 0), '1970-01-01');
  });
});
