const express = require('express');
const mongoose = require('mongoose');
const { Task, Institution, User } = require('../models');
const { protect } = require('../middleware/auth');
const { sendFollowUpReminder } = require('../services/emailService');

const router = express.Router();

// GET /api/tasks?institutionId=x
router.get('/', protect, async (req, res, next) => {
  try {
    const { institutionId } = req.query;
    if (!institutionId) {
      return res.status(400).json({
        success: false,
        message: 'institutionId query parameter is required',
        data: null,
        errors: null,
      });
    }

    const tasks = await Task.find({ institutionId }).sort({ dueDate: 1 });
    return res.status(200).json({ success: true, message: 'Tasks retrieved successfully', data: tasks, errors: null });
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks
router.post('/', protect, async (req, res, next) => {
  try {
    const { title, description, dueDate, institutionId, assignedTo } = req.body;

    if (!title || !dueDate || !institutionId || !assignedTo) {
      return res.status(400).json({
        success: false,
        message: 'Missing required task fields (title, dueDate, institutionId, assignedTo)',
        data: null,
        errors: null,
      });
    }

    const task = await Task.create({ title, description, dueDate, institutionId, assignedTo });

    // Fire follow-up reminder email to the assigned user (non-blocking)
    try {
      const [institution, assignedUser] = await Promise.all([
        Institution.findById(institutionId).select('name location'),
        User.findById(assignedTo).select('name email'),
      ]);
      if (institution && assignedUser) {
        sendFollowUpReminder(task, institution, assignedUser).catch((err) =>
          console.warn('Email notification failed silently:', err.message)
        );
      }
    } catch (emailErr) {
      console.warn('Could not dispatch follow-up email:', emailErr.message);
    }

    return res.status(201).json({ success: true, message: 'Task created successfully', data: task, errors: null });
  } catch (error) {
    next(error);
  }
});

// PUT /api/tasks/:id
router.put('/:id', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID', data: null, errors: null });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found', data: null, errors: null });
    }

    Object.assign(task, req.body);
    await task.save();

    return res.status(200).json({ success: true, message: 'Task updated successfully', data: task, errors: null });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
