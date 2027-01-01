const express = require('express');
const store = require('../db/store');

const router = express.Router();

// Only plain positive integers are ids. Number() alone would also accept
// spellings such as 0x1 and 1e0. Anything else matches no user.
function parseId(value) {
  return /^[1-9]\d*$/.test(value) ? Number(value) : undefined;
}

function isNonBlankString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// GET /users — list all users.
router.get('/', (req, res) => {
  res.json(store.listUsers());
});

// GET /users/:id — fetch one user, or 404 if it doesn't exist.
router.get('/:id', (req, res) => {
  const user = store.getUser(parseId(req.params.id));
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json(user);
});

// POST /users — create a user. Requires name and email.
router.post('/', (req, res) => {
  const { name, email } = req.body;
  if (!isNonBlankString(name) || !isNonBlankString(email)) {
    return res.status(400).json({ error: 'name and email are required' });
  }
  const user = store.createUser({ name, email });
  return res.status(201).json(user);
});

// PUT /users/:id — update an existing user (added in Project 2).
router.put('/:id', (req, res) => {
  const { name, email } = req.body;
  if (name === undefined && email === undefined) {
    return res.status(400).json({ error: 'name or email is required' });
  }
  if ([name, email].some((value) => value !== undefined && !isNonBlankString(value))) {
    return res.status(400).json({ error: 'name and email must be non-blank strings' });
  }
  const user = store.updateUser(parseId(req.params.id), { name, email });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json(user);
});

module.exports = router;
