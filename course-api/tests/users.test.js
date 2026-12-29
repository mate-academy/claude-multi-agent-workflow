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

test('GET /users returns the seeded users with id, name and email', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    { id: 2, name: 'Alan Turing', email: 'alan@example.com' },
  ]);
});

test('GET /users/:id returns the matching user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, {
    id: 1,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
  });
});

test('GET /users/:id returns 404 for a non-numeric id', async () => {
  const res = await request(app).get('/users/abc');
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.error, 'string');
});

test('POST /users returns the email and assigns incrementing ids', async () => {
  const first = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  const second = await request(app)
    .post('/users')
    .send({ name: 'Katherine Johnson', email: 'katherine@example.com' });
  assert.equal(first.status, 201);
  assert.deepStrictEqual(first.body, {
    id: 3,
    name: 'Grace Hopper',
    email: 'grace@example.com',
  });
  assert.equal(second.status, 201);
  assert.equal(second.body.id, 4);
});

const invalidPosts = [
  ['name is missing', { email: 'grace@example.com' }],
  ['email is missing', { name: 'Grace Hopper' }],
  ['both fields are missing', {}],
  ['name is an empty string', { name: '', email: 'grace@example.com' }],
  ['email is an empty string', { name: 'Grace Hopper', email: '' }],
];

for (const [label, body] of invalidPosts) {
  test(`POST /users returns 400 when ${label}`, async () => {
    const res = await request(app).post('/users').send(body);
    assert.equal(res.status, 400);
    assert.equal(typeof res.body.error, 'string');
    assert.equal(store.getUser(3), undefined);
  });
}

test('PUT /users/:id returns 400 when neither name nor email is given', async () => {
  const res = await request(app).put('/users/1').send({});
  assert.equal(res.status, 400);
  assert.equal(typeof res.body.error, 'string');
});

test('PUT /users/:id updates only the email', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ email: 'ada.l@example.com' });
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, {
    id: 1,
    name: 'Ada Lovelace',
    email: 'ada.l@example.com',
  });
});

test('PUT /users/:id updates both name and email', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ name: 'Ada L.', email: 'ada.l@example.com' });
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, {
    id: 1,
    name: 'Ada L.',
    email: 'ada.l@example.com',
  });
});

test('PUT /users/:id returns 404 for a non-numeric id', async () => {
  const res = await request(app).put('/users/abc').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.error, 'string');
});
