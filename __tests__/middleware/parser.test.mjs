import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('parser-basic');

// Morgan writes to process.stdout. Keep a copy of every line so the log format
// and the skip rule can be checked.
const logLines = [];
const originalWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) => {
  const text = String(chunk);
  if (text.startsWith('parser-log ')) {
    logLines.push(text.trim());
    return true;
  }
  return originalWrite(chunk, ...rest);
};

const app = await startApp();
after(async () => {
  await app.close();
  process.stdout.write = originalWrite;
});

const waitForLog = async predicate => {
  for (let i = 0; i < 50; i++) {
    if (logLines.some(predicate))
      return true;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  return false;
};

test('a JSON body is parsed into req.body', async () => {
  const res = await fetch(`${app.url}/echo`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({name: 'sweet', tags: ['a', 'b']}),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {body: {name: 'sweet', tags: ['a', 'b']}});
});

test('a URL-encoded body is parsed with nested keys', async () => {
  const res = await fetch(`${app.url}/echo`, {
    method: 'POST',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: 'name=sweet&user[age]=20&list[]=1&list[]=2',
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {body: {name: 'sweet', user: {age: '20'}, list: ['1', '2']}});
});

test('malformed JSON is rejected with 400', async () => {
  const res = await fetch(`${app.url}/echo`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: '{"name":',
  });
  assert.equal(res.status, 400);
});

test('a JSON body larger than max_body_size is rejected with 413', async () => {
  const res = await fetch(`${app.url}/echo`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({data: 'x'.repeat(2048)}),
  });
  assert.equal(res.status, 413);
});

test('a URL-encoded body larger than max_body_size is rejected with 413', async () => {
  const res = await fetch(`${app.url}/echo`, {
    method: 'POST',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: `data=${'x'.repeat(2048)}`,
  });
  assert.equal(res.status, 413);
});

test('a body within max_body_size is accepted', async () => {
  const res = await fetch(`${app.url}/echo`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({data: 'x'.repeat(512)}),
  });
  assert.equal(res.status, 200);
});

test('cookies are parsed into req.cookies', async () => {
  const res = await fetch(`${app.url}/echo/cookies`, {headers: {cookie: 'a=1; b=hello%20world'}});
  assert.deepEqual(await res.json(), {a: '1', b: 'hello world'});
});

test('the query string is parsed with nested objects and arrays', async () => {
  const res = await fetch(`${app.url}/echo/query?filter[name]=sweet&ids[]=1&ids[]=2`);
  assert.deepEqual(await res.json(), {filter: {name: 'sweet'}, ids: ['1', '2']});
});

test('files in public/ are served as static files', async () => {
  const res = await fetch(`${app.url}/hello.txt`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'hello from public\n');

  const css = await fetch(`${app.url}/css/site.css`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
});

test('a missing static file falls through to 404', async () => {
  const res = await fetch(`${app.url}/missing.txt`);
  assert.equal(res.status, 404);
});

test('requests are logged with the format from config/logging.js', async () => {
  await fetch(`${app.url}/echo/loud`);
  assert.ok(await waitForLog(line => line === 'parser-log GET /echo/loud 200'), `log lines: ${JSON.stringify(logLines)}`);
});

test('requests matched by the skip function are not logged', async () => {
  await fetch(`${app.url}/echo/quiet`);
  await fetch(`${app.url}/echo/loud?after-quiet`);
  assert.ok(await waitForLog(line => line.includes('/echo/loud?after-quiet')));
  assert.ok(!logLines.some(line => line.includes('/echo/quiet')), `log lines: ${JSON.stringify(logLines)}`);
});
