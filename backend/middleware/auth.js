const jwt = require('jsonwebtoken');
const { usersDb } = require('../db');

const auth = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'taskflow_jwt_secret_key_change_in_production'
    );

    // Load user from NeDB
    usersDb.findOne({ _id: decoded.userId }, (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'User not found.' });
      }
      // Attach user to request (omit password)
      const { password: _pw, ...safeUser } = user;
      req.user = safeUser;
      next();
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

module.exports = auth;
