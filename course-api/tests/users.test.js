const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

const ADA = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' };
const ALAN = { id: 2, name: 'Alan Turing', email: 'alan@example.com' };

test.beforeEach(() => store.reset());

test('GET /users returns the seeded list', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, [ADA, ALAN]);
});

test('GET /users/:id returns the user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, ADA);
});

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('GET /users/:id returns 404 for a non-numeric id', async () => {
  const res = await request(app).get('/users/abc');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('POST /users creates a user', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(res.status, 201);
  assert.deepEqual(res.body, { id: 3, name: 'Grace Hopper', email: 'grace@example.com' });
});

test('POST /users stores the user for a follow-up read', async () => {
  const created = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  const res = await request(app).get(`/users/${created.body.id}`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: 3, name: 'Grace Hopper', email: 'grace@example.com' });
});

test('POST /users returns 400 when name is missing', async () => {
  const res = await request(app).post('/users').send({ email: 'grace@example.com' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('POST /users returns 400 when email is missing', async () => {
  const res = await request(app).post('/users').send({ name: 'Grace Hopper' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('POST /users returns 400 for an empty object', async () => {
  const res = await request(app).post('/users').send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('POST /users returns 400 when there is no body', async () => {
  const res = await request(app).post('/users');
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('POST /users returns 400 when name is an empty string', async () => {
  const res = await request(app).post('/users').send({ name: '', email: 'grace@example.com' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('PUT /users/:id updates an existing user', async () => {
  const res = await request(app).put('/users/1').send({ name: 'Ada L.' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: 1, name: 'Ada L.', email: 'ada@example.com' });
});

test('PUT /users/:id updates only the email', async () => {
  const res = await request(app).put('/users/1').send({ email: 'ada.new@example.com' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: 1, name: 'Ada Lovelace', email: 'ada.new@example.com' });
});

test('PUT /users/:id updates both name and email', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ name: 'Ada L.', email: 'ada.new@example.com' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: 1, name: 'Ada L.', email: 'ada.new@example.com' });
});

test('PUT /users/:id stores the change for a follow-up read', async () => {
  await request(app).put('/users/1').send({ name: 'Ada L.' });
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: 1, name: 'Ada L.', email: 'ada@example.com' });
});

test('PUT /users/:id returns 400 when neither field is given', async () => {
  const res = await request(app).put('/users/1').send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('PUT /users/:id returns 400 for an empty body on a missing user', async () => {
  const res = await request(app).put('/users/999').send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('PUT /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
  assert.deepEqual(store.listUsers(), [ADA, ALAN]);
});

test('GET /health returns the service status', async () => {
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.body).sort(), ['status', 'uptime']);
  assert.equal(res.body.status, 'ok');
  assert.equal(typeof res.body.uptime, 'number');
});
