const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { usersDb } = require('../db');
const auth = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_jwt_secret_key_change_in_production';

const generateToken = (userId) =>
  jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: 'All fields are required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    if (!/^\S+@\S+\.\S+$/.test(email))
      return res.status(400).json({ error: 'Invalid email format' });

    // Check duplicate email
    usersDb.findOne({ email: email.toLowerCase() }, async (err, existing) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      if (existing) return res.status(400).json({ error: 'Email is already registered' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const now = new Date().toISOString();

      usersDb.insert(
        { name: name.trim(), email: email.toLowerCase(), password: hashedPassword, createdAt: now },
        (err, newUser) => {
          if (err) return res.status(500).json({ error: 'Failed to create user' });
          const token = generateToken(newUser._id);
          res.status(201).json({
            token,
            user: { id: newUser._id, name: newUser.name, email: newUser.email }
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    usersDb.findOne({ email: email.toLowerCase() }, async (err, user) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      if (!user) return res.status(400).json({ error: 'Invalid email or password' });

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ error: 'Invalid email or password' });

      const token = generateToken(user._id);
      res.json({
        token,
        user: { id: user._id, name: user.name, email: user.email }
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.json({
    user: { id: req.user._id, name: req.user.name, email: req.user.email }
  });
});

module.exports = router;
