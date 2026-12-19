import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {useFixtureCopy, startApp} from '../lib/sweet.mjs';

// A copy, because the disk storage test writes into uploads/.
const fixture = useFixtureCopy('upload-enabled');
const app = await startApp();
after(async () => {
  await app.close();
  fixture.cleanup();
});

function textFile(content, type = 'text/plain') {
  return new Blob([content], {type});
}

async function post(pathname, body, headers) {
  const res = await fetch(`${app.url}${pathname}`, {method: 'POST', body, headers});
  return {status: res.status, json: await res.json()};
}

test('a single-file middleware from resolve_middleware puts the file on req.file', async () => {
  const form = new FormData();
  form.append('avatar', textFile('avatar-bytes', 'image/png'), 'me.png');
  form.append('nickname', 'alice');
  const {status, json} = await post('/avatar', form);
  assert.equal(status, 200);
  assert.deepEqual(json.file, {
    fieldname: 'avatar',
    originalname: 'me.png',
    mimetype: 'image/png',
    size: 12,
    content: 'avatar-bytes',
  });
  assert.deepEqual(json.body, {nickname: 'alice'});
});

test('an array middleware puts the files on req.files as an array', async () => {
  const form = new FormData();
  form.append('photos', textFile('one'), 'one.txt');
  form.append('photos', textFile('two'), 'two.txt');
  const {status, json} = await post('/gallery', form);
  assert.equal(status, 200);
  assert.deepEqual(json.files.map(file => file.originalname), ['one.txt', 'two.txt']);
  assert.deepEqual(json.files.map(file => file.content), ['one', 'two']);
});

test('a fields middleware puts the files on req.files by field name', async () => {
  const form = new FormData();
  form.append('logo', textFile('logo'), 'logo.txt');
  form.append('eyecatch', textFile('eyecatch'), 'eyecatch.txt');
  const {status, json} = await post('/firms', form);
  assert.equal(status, 200);
  assert.equal(json.files.logo[0].originalname, 'logo.txt');
  assert.equal(json.files.eyecatch[0].content, 'eyecatch');
});

test('a disk storage middleware writes the file where its storage says', async () => {
  const form = new FormData();
  form.append('document', textFile('saved to disk'), 'report.txt');
  const {status, json} = await post('/documents', form);
  assert.equal(status, 200);
  const saved = path.join(fixture.dir, 'uploads', 'saved-report.txt');
  assert.equal(json.file.path, saved);
  assert.equal(fs.readFileSync(saved, 'utf8'), 'saved to disk');
});

test('errors from the Multer middleware reach the error handler', async () => {
  const tooMany = new FormData();
  for (const name of ['a.txt', 'b.txt', 'c.txt'])
    tooMany.append('photos', textFile(name), name);
  const limit = await post('/gallery', tooMany);
  assert.equal(limit.status, 500);
  assert.equal(limit.json.code, 'LIMIT_UNEXPECTED_FILE');

  const wrongType = new FormData();
  wrongType.append('document', textFile('not a pdf'), 'note.txt');
  const filtered = await post('/pdf-only', wrongType);
  assert.equal(filtered.status, 500);
  assert.equal(filtered.json.message, 'Only PDF files are allowed');
});

test('when resolve_middleware returns null, text fields are parsed and req.file is not set', async () => {
  const form = new FormData();
  form.append('title', 'hello');
  form.append('tags', 'a');
  form.append('tags', 'b');
  const {status, json} = await post('/form', form);
  assert.equal(status, 200);
  assert.deepEqual(json.body, {title: 'hello', tags: ['a', 'b']});
  assert.equal(json.file, null);
  assert.equal(json.files, null);
});

test('when resolve_middleware returns null, a request that carries a file is rejected', async () => {
  const form = new FormData();
  form.append('attachment', textFile('x'), 'x.txt');
  const {status, json} = await post('/form', form);
  assert.equal(status, 500);
  assert.equal(json.code, 'LIMIT_UNEXPECTED_FILE');
});

test('resolve_middleware receives the request and the multer module', async () => {
  globalThis.uploadCalls.length = 0;
  const form = new FormData();
  form.append('avatar', textFile('x'), 'x.png');
  await post('/avatar', form);
  // Inside the route file the request path is relative to the file's URL.
  assert.deepEqual(globalThis.uploadCalls, [
    {method: 'POST', baseUrl: '/avatar', path: '/', multerHasMemoryStorage: true},
  ]);
});

test('non-multipart requests skip resolve_middleware and keep their parsed body', async () => {
  globalThis.uploadCalls.length = 0;
  const json = await post('/avatar', JSON.stringify({nickname: 'bob'}), {'content-type': 'application/json'});
  assert.equal(json.status, 200);
  assert.deepEqual(json.json, {body: {nickname: 'bob'}, file: null, files: null});

  const urlencoded = await post('/avatar', 'nickname=carol', {'content-type': 'application/x-www-form-urlencoded'});
  assert.deepEqual(urlencoded.json.body, {nickname: 'carol'});

  assert.equal(globalThis.uploadCalls.length, 0);
});

test('resolve_middleware can match the route file URL with req.baseUrl as in docs/file-upload.md', async () => {
  const form = new FormData();
  form.append('file', textFile('doc style'), 'doc.txt');
  const {status, json} = await post('/api/docstyle', form);
  assert.equal(status, 200);
  assert.equal(json.file?.content, 'doc style');
});
