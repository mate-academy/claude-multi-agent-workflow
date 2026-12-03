const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

function assertJsonError(res, status) {
  assert.equal(res.status, status);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(typeof res.body.error, 'string');
  assert.notEqual(res.body.error, '');
}

for (const [method, path] of [['post', '/users'], ['put', '/users/1']]) {
  test(`${method.toUpperCase()} ${path} with malformed JSON returns a JSON 400`, async () => {
    const res = await request(app)[method](path)
      .set('Content-Type', 'application/json')
      .send('{"name":');
    assertJsonError(res, 400);
  });

  test(`${method.toUpperCase()} ${path} with an oversized body returns a JSON 413`, async () => {
    // express.json() limits bodies to 100kb by default.
    const res = await request(app)[method](path)
      .send({ name: 'a'.repeat(200 * 1024), email: 'a@example.com' });
    assertJsonError(res, 413);
  });
}

for (const [method, path] of [['get', '/nope'], ['delete', '/users/1']]) {
  test(`${method.toUpperCase()} ${path} returns a JSON 404`, async () => {
    const res = await request(app)[method](path);
    assertJsonError(res, 404);
  });
}

test('an unexpected error returns a JSON 500 without leaking details', async (t) => {
  const failure = new Error('secret store failure');
  t.mock.method(store, 'getUser', () => { throw failure; });
  const log = t.mock.method(console, 'error', () => {});
  const res = await request(app).get('/users/1');
  assertJsonError(res, 500);
  assert.deepEqual(res.body, { error: 'Internal server error' });
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], failure);
});

test('POST /users with an unsupported charset returns a JSON 415', async () => {
  const res = await request(app)
    .post('/users')
    .set('Content-Type', 'application/json; charset=latin1')
    .send('{}');
  assertJsonError(res, 415);
  assert.match(res.body.error, /unsupported charset/);
});
