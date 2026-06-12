const express = require('express');
const router = express.Router();
const { tasksDb } = require('../db');
const auth = require('../middleware/auth');

// Helper: emit real-time event to the user's room
const notifySocket = (req, eventName, data) => {
  const io = req.app.get('io');
  if (io && req.user) io.to(req.user._id).emit(eventName, data);
};

// Promisify NeDB operations for cleaner code
const dbFind = (db, query, sort) =>
  new Promise((resolve, reject) =>
    db.find(query).sort(sort || {}).exec((err, docs) => (err ? reject(err) : resolve(docs)))
  );
const dbFindOne = (db, query) =>
  new Promise((resolve, reject) =>
    db.findOne(query, (err, doc) => (err ? reject(err) : resolve(doc)))
  );
const dbInsert = (db, doc) =>
  new Promise((resolve, reject) =>
    db.insert(doc, (err, newDoc) => (err ? reject(err) : resolve(newDoc)))
  );
const dbUpdate = (db, query, update) =>
  new Promise((resolve, reject) =>
    db.update(query, update, { returnUpdatedDocs: true }, (err, _, doc) => (err ? reject(err) : resolve(doc)))
  );
const dbRemove = (db, query) =>
  new Promise((resolve, reject) =>
    db.remove(query, {}, (err) => (err ? reject(err) : resolve()))
  );

// GET /api/tasks
router.get('/', auth, async (req, res) => {
  try {
    const { search, status, priority, sortBy } = req.query;

    // Build query
    const query = { userId: req.user._id };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (search) query.title = new RegExp(search, 'i');

    // Build sort
    let sort = { dueDate: 1 };
    if (sortBy === 'dueDateDesc') sort = { dueDate: -1 };
    else if (sortBy === 'createdDateAsc') sort = { createdAt: 1 };
    else if (sortBy === 'createdDateDesc') sort = { createdAt: -1 };

    const tasks = await dbFind(tasksDb, query, sort);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// POST /api/tasks
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, priority, status, dueDate } = req.body;

    if (!title) return res.status(400).json({ error: 'Title is required' });
    if (!dueDate) return res.status(400).json({ error: 'Due date is required' });

    const now = new Date().toISOString();
    const task = await dbInsert(tasksDb, {
      userId: req.user._id,
      title: title.trim(),
      description: description || '',
      priority: priority || 'Medium',
      status: status || 'Pending',
      dueDate: new Date(dueDate).toISOString(),
      createdAt: now,
      updatedAt: now
    });

    notifySocket(req, 'taskCreated', task);
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT /api/tasks/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const task = await dbFindOne(tasksDb, { _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found or unauthorized' });

    const { title, description, priority, status, dueDate } = req.body;
    const updates = { updatedAt: new Date().toISOString() };
    if (title !== undefined) updates.title = title.trim();
    if (description !== undefined) updates.description = description;
    if (priority !== undefined) updates.priority = priority;
    if (status !== undefined) updates.status = status;
    if (dueDate !== undefined) updates.dueDate = new Date(dueDate).toISOString();

    const updated = await dbUpdate(tasksDb, { _id: req.params.id }, { $set: updates });
    notifySocket(req, 'taskUpdated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await dbFindOne(tasksDb, { _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found or unauthorized' });

    await dbRemove(tasksDb, { _id: req.params.id });
    notifySocket(req, 'taskDeleted', req.params.id);
    res.json({ message: 'Task deleted successfully', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
