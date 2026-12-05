const express = require('express');
const crypto = require('crypto');
const pool = require('./db');

const app = express();
app.use(express.json());


function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}


app.post('/users', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ error: 'name, email and password are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, hashPassword(password)]
    );
    return res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    // 23505 = unique_violation: the email is already registered.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email already registered' });
    }
    console.error(err);
    return res.status(500).json({ error: 'internal server error' });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

module.exports = app;
