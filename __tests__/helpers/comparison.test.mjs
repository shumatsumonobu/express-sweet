import {test, describe} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const {helpers: {comparison: c}} = await loadSweet();

const hbs = requireFromRoot('handlebars').create();
hbs.registerHelper({...c});
const render = (template, context = {}) => hbs.compile(template)(context);

describe('eq / eqw / neq / neqw', () => {
  test('eq uses strict equality', () => {
    assert.equal(c.eq('active', 'active'), true);
    assert.equal(c.eq(1, '1'), false);
    assert.equal(c.eq(null, undefined), false);
    assert.equal(c.eq(NaN, NaN), false);
  });

  test('eqw uses loose equality', () => {
    assert.equal(c.eqw(123, '123'), true);
    assert.equal(c.eqw(null, undefined), true);
    assert.equal(c.eqw(0, ''), true);
    assert.equal(c.eqw(1, 2), false);
  });

  test('neq uses strict inequality', () => {
    assert.equal(c.neq(1, '1'), true);
    assert.equal(c.neq('a', 'a'), false);
  });

  test('neqw uses loose inequality', () => {
    assert.equal(c.neqw(1, '1'), false);
    assert.equal(c.neqw(null, undefined), false);
    assert.equal(c.neqw(1, 2), true);
  });

  test('equality helpers work as if conditions', () => {
    assert.equal(render("{{#if (eq status 'active')}}on{{else}}off{{/if}}", {status: 'active'}), 'on');
    assert.equal(render("{{#if (eq status 'active')}}on{{else}}off{{/if}}", {status: 'closed'}), 'off');
    assert.equal(render("{{#if (eqw id '123')}}y{{else}}n{{/if}}", {id: 123}), 'y');
    assert.equal(render("{{#if (eq id '123')}}y{{else}}n{{/if}}", {id: 123}), 'n');
    assert.equal(render("{{#if (neq status 'inactive')}}y{{else}}n{{/if}}", {status: 'active'}), 'y');
    assert.equal(render('{{#if (neqw a b)}}y{{else}}n{{/if}}', {a: '1', b: 1}), 'n');
  });

  test('equality helpers render booleans inline', () => {
    assert.equal(render("{{eq status 'active'}}", {status: 'active'}), 'true');
    assert.equal(render('{{neq a b}}', {a: 1, b: 1}), 'false');
  });

  test('undefined template variables compare as undefined', () => {
    assert.equal(render('{{eq missing undefined}}'), 'true');
    assert.equal(render("{{eq missing ''}}"), 'false');
  });
});

describe('lt / lte / gt / gte', () => {
  test('lt', () => {
    assert.equal(c.lt(1, 2), true);
    assert.equal(c.lt(2, 2), false);
    assert.equal(c.lt(3, 2), false);
  });

  test('lte', () => {
    assert.equal(c.lte(1, 2), true);
    assert.equal(c.lte(2, 2), true);
    assert.equal(c.lte(3, 2), false);
  });

  test('gt', () => {
    assert.equal(c.gt(3, 2), true);
    assert.equal(c.gt(2, 2), false);
    assert.equal(c.gt(1, 2), false);
  });

  test('gte', () => {
    assert.equal(c.gte(3, 2), true);
    assert.equal(c.gte(2, 2), true);
    assert.equal(c.gte(1, 2), false);
  });

  test('a numeric string compared with a number is coerced to a number', () => {
    assert.equal(c.lt('5', 10), true);
    assert.equal(c.gt('10', 5), true);
  });

  test('two strings compare lexicographically', () => {
    assert.equal(c.lt('10', '9'), true);
    assert.equal(c.lt('a', 'b'), true);
  });

  test('comparisons involving NaN or undefined are false', () => {
    assert.equal(c.lt(undefined, 1), false);
    assert.equal(c.gt(undefined, 1), false);
    assert.equal(c.gte(NaN, NaN), false);
  });

  test('relational helpers work as if conditions', () => {
    assert.equal(render('{{#if (lt age 18)}}Minor{{else}}Adult{{/if}}', {age: 17}), 'Minor');
    assert.equal(render('{{#if (lt age 18)}}Minor{{else}}Adult{{/if}}', {age: 18}), 'Adult');
    assert.equal(render('{{#if (lte count max)}}ok{{/if}}', {count: 5, max: 5}), 'ok');
    assert.equal(render('{{#if (gt score 100)}}High{{/if}}', {score: 101}), 'High');
    assert.equal(render('{{#if (gte count min)}}ok{{/if}}', {count: 1, min: 1}), 'ok');
  });
});

describe('not', () => {
  test('negates truthiness', () => {
    assert.equal(c.not(true), false);
    assert.equal(c.not(false), true);
    assert.equal(c.not(0), true);
    assert.equal(c.not(''), true);
    assert.equal(c.not(null), true);
    assert.equal(c.not(undefined), true);
    assert.equal(c.not('x'), false);
    assert.equal(c.not([]), false);
  });

  test('works nested in a template', () => {
    assert.equal(render("{{#if (not (eq status 'closed'))}}open{{else}}closed{{/if}}", {status: 'open'}), 'open');
    assert.equal(render("{{#if (not (eq status 'closed'))}}open{{else}}closed{{/if}}", {status: 'closed'}), 'closed');
    assert.equal(render('{{not isDisabled}}', {isDisabled: false}), 'true');
  });
});

describe('ifx', () => {
  test('returns the first value when the condition is truthy', () => {
    assert.equal(c.ifx(true, 'Yes', 'No'), 'Yes');
    assert.equal(c.ifx(1, 'Yes', 'No'), 'Yes');
  });

  test('returns the second value when the condition is falsy', () => {
    assert.equal(c.ifx(false, 'Yes', 'No'), 'No');
    assert.equal(c.ifx(0, 'Yes', 'No'), 'No');
    assert.equal(c.ifx('', 'Yes', 'No'), 'No');
  });

  test('renders in a template', () => {
    assert.equal(render("{{ifx isActive 'Yes' 'No'}}", {isActive: true}), 'Yes');
    assert.equal(render("{{ifx isActive 'Yes' 'No'}}", {isActive: false}), 'No');
    assert.equal(render("{{ifx (eq role 'admin') 'Administrator' 'User'}}", {role: 'admin'}), 'Administrator');
    assert.equal(render("{{ifx (eq role 'admin') 'Administrator' 'User'}}", {role: 'guest'}), 'User');
  });

  test('renders an empty string when the else value is omitted and the condition is falsy', () => {
    assert.equal(render("[{{ifx isActive 'Yes'}}]", {isActive: false}), '[]');
    assert.equal(render("[{{ifx isActive 'Yes'}}]", {isActive: true}), '[Yes]');
    assert.equal(render('[{{ifx hasItems count}}]', {hasItems: true, count: 3}), '[3]');
    assert.equal(render('[{{ifx hasItems count}}]', {hasItems: false, count: 3}), '[]');
  });

  test('omitted else value also works as a subexpression', () => {
    assert.equal(render("[{{ifx (eq 1 2) 'Y'}}]"), '[]');
    assert.equal(render("{{#if (ifx flag 'x')}}T{{else}}F{{/if}}", {flag: false}), 'F');
  });

  test('a plain object given as the else value is returned unchanged', () => {
    const fallback = {hash: {}, name: 'other'};
    assert.equal(c.ifx(false, 'Yes', fallback), fallback);
  });
});

describe('empty / notEmpty', () => {
  const emptyValues = [['empty string', ''], ['spaces', '   '], ['tabs and newlines', '\t\n'],
    ['full-width spaces', '\u3000\u3000'], ['mixed whitespace', ' \u3000 '], ['empty array', []],
    ['null', null], ['undefined', undefined], ['zero', 0], ['false', false], ['NaN', NaN]];
  const filledValues = [['text', 'a'], ['text with padding', '\u3000 a \u3000'], ['array', [0]],
    ['object', {a: 1}], ['empty object', {}], ['number', 1], ['true', true], ['string zero', '0']];

  for (const [label, value] of emptyValues) {
    test(`${label} is empty`, () => {
      assert.equal(c.empty(value), true);
      assert.equal(c.notEmpty(value), false);
    });
  }

  for (const [label, value] of filledValues) {
    test(`${label} is not empty`, () => {
      assert.equal(c.empty(value), false);
      assert.equal(c.notEmpty(value), true);
    });
  }

  test('work as if conditions', () => {
    assert.equal(render('{{#if (empty items)}}No items{{else}}Has items{{/if}}', {items: []}), 'No items');
    assert.equal(render('{{#if (empty items)}}No items{{else}}Has items{{/if}}', {}), 'No items');
    assert.equal(render('{{#if (notEmpty items)}}Found {{count items}} items.{{/if}}', {items: [1, 2]}), 'Found 2 items.');
    assert.equal(render('{{#if (notEmpty name)}}y{{else}}n{{/if}}', {name: '\u3000'}), 'n');
  });
});

describe('count', () => {
  test('returns the array length', () => {
    assert.equal(c.count([1, 2, 3]), 3);
    assert.equal(c.count([]), 0);
  });

  test('returns false for non-arrays', () => {
    assert.equal(c.count('abc'), false);
    assert.equal(c.count({length: 2}), false);
    assert.equal(c.count(undefined), false);
    assert.equal(c.count(null), false);
  });

  test('renders and composes in a template', () => {
    assert.equal(render('{{count items}}', {items: ['a', 'b']}), '2');
    assert.equal(render('{{#if (gt (count items) 0)}}Has items{{else}}none{{/if}}', {items: ['a']}), 'Has items');
    assert.equal(render('{{#if (gt (count items) 0)}}Has items{{else}}none{{/if}}', {items: []}), 'none');
  });
});

describe('and / or', () => {
  test('and is true only when all values are truthy', () => {
    assert.equal(c.and(true, true), true);
    assert.equal(c.and(true, 1, 'x'), true);
    assert.equal(c.and(true, false), false);
    assert.equal(c.and(true, 0), false);
    assert.equal(c.and('', true), false);
  });

  test('or is true when any value is truthy', () => {
    assert.equal(c.or(false, true), true);
    assert.equal(c.or(0, '', 'x'), true);
    assert.equal(c.or(false, 0), false);
    assert.equal(c.or(null, undefined, ''), false);
  });

  test('ignore the Handlebars options object in templates', () => {
    assert.equal(render('{{and a b}}', {a: true, b: true}), 'true');
    assert.equal(render('{{and a b}}', {a: true, b: false}), 'false');
    assert.equal(render('{{or a b}}', {a: false, b: false}), 'false');
    assert.equal(render('{{or a b}}', {a: false, b: 'x'}), 'true');
  });

  test('accept more than two arguments in templates', () => {
    assert.equal(render('{{and a b c}}', {a: 1, b: 1, c: 0}), 'false');
    assert.equal(render('{{or a b c}}', {a: 0, b: 0, c: 1}), 'true');
  });

  test('treat object arguments as truthy in templates', () => {
    assert.equal(render('{{and user role}}', {user: {id: 1}, role: {name: 'admin'}}), 'true');
    assert.equal(render('{{or a b}}', {a: 0, b: {x: 1}}), 'true');
  });

  test('work as if conditions', () => {
    assert.equal(render('{{#if (and isLoggedIn isAdmin)}}admin{{else}}no{{/if}}', {isLoggedIn: true, isAdmin: true}), 'admin');
    assert.equal(render('{{#if (and isLoggedIn isAdmin)}}admin{{else}}no{{/if}}', {isLoggedIn: true}), 'no');
    assert.equal(render('{{#if (or hasError hasWarning)}}alert{{/if}}', {hasWarning: true}), 'alert');
    assert.equal(render('{{#if (and (gt n 0) (lt n 10))}}in{{else}}out{{/if}}', {n: 5}), 'in');
    assert.equal(render('{{#if (and (gt n 0) (lt n 10))}}in{{else}}out{{/if}}', {n: 10}), 'out');
  });
});

describe('coalesce', () => {
  test('returns the first truthy value', () => {
    assert.equal(c.coalesce(null, '', 'a', 'b'), 'a');
    assert.equal(c.coalesce('x'), 'x');
  });

  test('returns the last value when all are falsy', () => {
    assert.equal(c.coalesce(null, undefined, 0), 0);
    assert.equal(c.coalesce(null, ''), '');
  });

  test('renders the first non-empty value in a template', () => {
    assert.equal(render("{{coalesce nickname username 'Anonymous'}}", {nickname: '', username: 'alice'}), 'alice');
    assert.equal(render("{{coalesce nickname username 'Anonymous'}}", {nickname: 'Al', username: 'alice'}), 'Al');
    assert.equal(render("{{coalesce nickname username 'Anonymous'}}", {}), 'Anonymous');
  });

  test('returns the last falsy argument, not the options object, in a template', () => {
    assert.equal(render('[{{coalesce a b}}]', {a: 0, b: ''}), '[]');
  });

  test('returns object values in a template', () => {
    assert.equal(render('{{#with (coalesce a b)}}{{name}}{{/with}}', {b: {name: 'obj'}}), 'obj');
  });
});

describe('includes', () => {
  test('finds values with strict equality by default', () => {
    assert.equal(c.includes(['admin', 'user'], 'admin'), true);
    assert.equal(c.includes([1, 2], 3), false);
    assert.equal(c.includes(['1'], 1), false);
  });

  test('uses loose equality when strict is false', () => {
    assert.equal(c.includes(['1'], 1, false), true);
    assert.equal(c.includes([0], '', false), true);
    assert.equal(c.includes([2], 1, false), false);
  });

  test('returns false for empty arrays and non-arrays', () => {
    assert.equal(c.includes([], 'a'), false);
    assert.equal(c.includes('abc', 'a'), false);
    assert.equal(c.includes(undefined, 'a'), false);
    assert.equal(c.includes(null, null), false);
  });

  test('works in templates with and without the strict argument', () => {
    assert.equal(render("{{#if (includes roles 'admin')}}admin{{else}}no{{/if}}", {roles: ['admin']}), 'admin');
    assert.equal(render('{{includes ids id}}', {ids: ['1', '2'], id: 1}), 'false');
    assert.equal(render('{{includes ids id false}}', {ids: ['1', '2'], id: 1}), 'true');
    assert.equal(render("{{ifx (includes statuses status) 'active' 'inactive'}}", {statuses: ['a'], status: 'b'}), 'inactive');
    assert.equal(render('{{#each items}}{{#if (includes ../selected this.id)}}[{{this.id}}]{{/if}}{{/each}}',
      {items: [{id: 1}, {id: 2}, {id: 3}], selected: [1, 3]}), '[1][3]');
  });
});

describe('regexMatch', () => {
  test('tests a string against a pattern', () => {
    assert.equal(c.regexMatch('foo@example.com', '^[\\w.-]+@[\\w.-]+$'), true);
    assert.equal(c.regexMatch('not an email', '^[\\w.-]+@[\\w.-]+$'), false);
  });

  test('applies flags', () => {
    assert.equal(c.regexMatch('HTTPS://x', '^https://'), false);
    assert.equal(c.regexMatch('HTTPS://x', '^https://', 'i'), true);
    assert.equal(c.regexMatch('a\nb', '^b$', 'm'), true);
  });

  test('coerces numbers and booleans to strings', () => {
    assert.equal(c.regexMatch(123, '^\\d+$'), true);
    assert.equal(c.regexMatch(true, '^true$'), true);
  });

  test('matches the empty string', () => {
    assert.equal(c.regexMatch('', '^$'), true);
  });

  test('throws on an invalid pattern', () => {
    assert.throws(() => c.regexMatch('a', '('), SyntaxError);
  });

  test('works in templates with and without flags', () => {
    assert.equal(render("{{#if (regexMatch url '^https://' 'i')}}Secure{{else}}Insecure{{/if}}", {url: 'HTTPS://x'}), 'Secure');
    assert.equal(render("{{#if (regexMatch url '^https://')}}Secure{{else}}Insecure{{/if}}", {url: 'HTTPS://x'}), 'Insecure');
    assert.equal(render("{{regexMatch n '^\\d+$'}}", {n: 42}), 'true');
  });
});
