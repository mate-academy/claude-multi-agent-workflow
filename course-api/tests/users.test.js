const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

test('GET /users returns the seeded list', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.equal(res.body.length, 2);
});

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
});

test('POST /users creates a user', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, 'Grace Hopper');
  assert.ok(res.body.id);
});

test('PUT /users/:id updates an existing user', async () => {
  const res = await request(app).put('/users/1').send({ name: 'Ada L.' });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Ada L.');
});

test('PUT /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
});

function assertJsonError(res, status) {
  assert.equal(res.status, status);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(typeof res.body.error, 'string');
  assert.notEqual(res.body.error, '');
}

test('GET /users/:id returns an existing user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' });
});

for (const body of [{ name: 'Grace' }, { email: 'grace@example.com' }]) {
  test(`POST /users returns 400 for a missing field: ${JSON.stringify(body)}`, async () => {
    const res = await request(app).post('/users').send(body);
    assertJsonError(res, 400);
    assert.equal(store.listUsers().length, 2);
  });
}

for (const body of [
  { name: 123, email: true },
  { name: {}, email: [] },
  { name: '   ', email: '   ' },
]) {
  test(`POST /users returns 400 for invalid values: ${JSON.stringify(body)}`, async () => {
    const res = await request(app).post('/users').send(body);
    assertJsonError(res, 400);
    assert.equal(store.listUsers().length, 2);
  });
}

test('PUT /users/:id returns 400 when neither name nor email is sent', async () => {
  const res = await request(app).put('/users/1').send({});
  assertJsonError(res, 400);
});

for (const body of [{ name: null }, { name: '' }, { email: 123 }, { name: {} }]) {
  test(`PUT /users/:id returns 400 and keeps data for ${JSON.stringify(body)}`, async () => {
    const before = { ...store.getUser(1) };
    const res = await request(app).put('/users/1').send(body);
    assertJsonError(res, 400);
    assert.deepEqual(store.getUser(1), before);
  });
}

for (const id of ['abc', '0x1', '1e0', '1.0']) {
  test(`GET /users/${id} returns 400 for an invalid id`, async () => {
    const res = await request(app).get(`/users/${id}`);
    assertJsonError(res, 400);
  });

  test(`PUT /users/${id} returns 400 for an invalid id`, async () => {
    const before = { ...store.getUser(1) };
    const res = await request(app).put(`/users/${id}`).send({ name: 'Changed' });
    assertJsonError(res, 400);
    assert.deepEqual(store.getUser(1), before);
  });
}

for (const id of ['0', '007']) {
  test(`GET /users/${id} returns 400 for an invalid id`, async () => {
    const res = await request(app).get(`/users/${id}`);
    assertJsonError(res, 400);
  });
}

for (const [method, path, body] of [
  ['post', '/users', { name: 'Bob', email: 'not-an-email' }],
  ['put', '/users/1', { email: 'x' }],
]) {
  test(`${method.toUpperCase()} ${path} returns 400 for a malformed email`, async () => {
    const before = store.listUsers().map((user) => ({ ...user }));
    const res = await request(app)[method](path).send(body);
    assertJsonError(res, 400);
    assert.deepEqual(store.listUsers(), before);
  });
}

for (const [method, path, status] of [['post', '/users', 201], ['put', '/users/1', 200]]) {
  test(`${method.toUpperCase()} ${path} trims name and email before storing`, async () => {
    const res = await request(app)[method](path)
      .send({ name: '  Bob  ', email: ' bob@example.com ' });
    assert.equal(res.status, status);
    const stored = store.getUser(res.body.id);
    assert.equal(stored.name, 'Bob');
    assert.equal(stored.email, 'bob@example.com');
  });
}
