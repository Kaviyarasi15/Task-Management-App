/**
 * db.js - Shared NeDB datastore instances
 * Data is persisted to ./data/*.db files automatically
 */
const Datastore = require('@seald-io/nedb');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const usersDb = new Datastore({
  filename: path.join(dataDir, 'users.db'),
  autoload: true
});

const tasksDb = new Datastore({
  filename: path.join(dataDir, 'tasks.db'),
  autoload: true
});

// Create unique index on users email
usersDb.ensureIndex({ fieldName: 'email', unique: true });

// Index tasks by userId for faster queries
tasksDb.ensureIndex({ fieldName: 'userId' });

module.exports = { usersDb, tasksDb };
