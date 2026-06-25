const mongoose = require('mongoose');
const { Institution, Task, Interaction, User } = require('../models');
const aiQueue = require('../config/queue');
const { scoreLead } = require('../services/aiService');
const { sendLeadAssigned } = require('../services/emailService');

// GET /api/leads
const getLeads = async (req, res, next) => {
  try {
    const { status, priority, assignedTo, institutionType, search, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (institutionType) filter.institutionType = institutionType;
    if (assignedTo && mongoose.isValidObjectId(assignedTo)) filter.assignedTo = assignedTo;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
      ];
    }

    const limitVal = parseInt(limit, 10);
    const skipVal = (parseInt(page, 10) - 1) * limitVal;

    const [rows, count] = await Promise.all([
      Institution.find(filter)
        .sort({ createdAt: -1 })
        .skip(skipVal)
        .limit(limitVal)
        .populate('assignedTo', 'name email role'),
      Institution.countDocuments(filter),
    ]);

    // Manually attach tasks (populate across collections)
    const ids = rows.map((r) => r._id);
    const tasks = await Task.find({ institutionId: { $in: ids } }).select('title dueDate completed institutionId');
    const taskMap = {};
    tasks.forEach((t) => {
      const key = t.institutionId.toString();
      if (!taskMap[key]) taskMap[key] = [];
      taskMap[key].push(t);
    });

    const leads = rows.map((r) => {
      const obj = r.toObject({ virtuals: true });
      obj.id = obj._id;
      obj.tasks = taskMap[obj._id.toString()] || [];
      if (obj.assignedTo) {
        obj.assignedUser = { ...obj.assignedTo };
        obj.assignedUser.id = obj.assignedUser._id;
      } else {
        obj.assignedUser = null;
      }
      return obj;
    });

    return res.status(200).json({
      success: true,
      message: 'Leads retrieved successfully',
      data: {
        leads,
        pagination: {
          total: count,
          page: parseInt(page, 10),
          limit: limitVal,
          pages: Math.ceil(count / limitVal),
        },
      },
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/leads/stats
const getStats = async (req, res, next) => {
  try {
    const totalLeads = await Institution.countDocuments();
    const activeLeads = await Institution.countDocuments({ status: { $ne: 'Closed' } });

    // Group by status
    const statusAgg = await Institution.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const statusBreakdown = {};
    statusAgg.forEach((s) => { statusBreakdown[s._id] = s.count; });

    // Meetings this week
    const now = new Date();
    const dayOfWeek = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const meetingsThisWeek = await Interaction.countDocuments({
      type: 'meeting',
      date: { $gte: startOfWeek, $lte: endOfWeek },
    });

    const closedCount = statusBreakdown['Closed'] || 0;
    const conversionRate = totalLeads > 0
      ? parseFloat(((closedCount / totalLeads) * 100).toFixed(2))
      : 0;

    return res.status(200).json({
      success: true,
      message: 'Leads statistics calculated successfully',
      data: { totalLeads, activeLeads, meetingsThisWeek, conversionRate, statusBreakdown },
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/leads/:id
const getLeadById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID', data: null, errors: null });
    }

    const lead = await Institution.findById(id)
      .populate('assignedTo', 'id name email role');

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found', data: null, errors: null });
    }

    const [tasks, interactions] = await Promise.all([
      Task.find({ institutionId: id }).sort({ dueDate: 1 }),
      Interaction.find({ institutionId: id }).sort({ date: -1 }),
    ]);

    const obj = lead.toObject({ virtuals: true });
    obj.id = obj._id;
    obj.tasks = tasks;
    obj.interactions = interactions;
    if (obj.assignedTo) {
      obj.assignedUser = { ...obj.assignedTo };
      obj.assignedUser.id = obj.assignedUser._id;
    } else {
      obj.assignedUser = null;
    }

    return res.status(200).json({
      success: true,
      message: 'Lead details retrieved successfully',
      data: obj,
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/leads
const createLead = async (req, res, next) => {
  try {
    const newLead = await Institution.create(req.body);

    // Queue AI scoring
    try {
      await aiQueue.add('score', { leadId: newLead._id.toString() });
    } catch (queueErr) {
      console.warn('Unable to queue AI job (Redis offline?):', queueErr.message);
    }

    // Send lead assignment email if assignedTo is provided (non-blocking)
    if (newLead.assignedTo) {
      try {
        const assignedUser = await User.findById(newLead.assignedTo).select('name email');
        if (assignedUser) {
          sendLeadAssigned(newLead, assignedUser).catch((err) =>
            console.warn('Lead assignment email failed silently:', err.message)
          );
        }
      } catch (emailErr) {
        console.warn('Could not dispatch lead assignment email:', emailErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Lead created successfully and queued for AI analysis',
      data: newLead,
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/leads/:id
const updateLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID', data: null, errors: null });
    }

    const lead = await Institution.findById(id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found', data: null, errors: null });
    }

    const previousAssignedTo = lead.assignedTo?.toString();
    Object.assign(lead, req.body);
    await lead.save();

    // If assignedTo changed, notify new owner (non-blocking)
    const newAssignedTo = req.body.assignedTo?.toString();
    if (newAssignedTo && newAssignedTo !== previousAssignedTo) {
      try {
        const assignedUser = await User.findById(newAssignedTo).select('name email');
        if (assignedUser) {
          sendLeadAssigned(lead, assignedUser).catch((err) =>
            console.warn('Lead reassignment email failed silently:', err.message)
          );
        }
      } catch (emailErr) {
        console.warn('Could not dispatch lead reassignment email:', emailErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Lead updated successfully',
      data: lead,
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/leads/:id  (soft delete)
const deleteLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID', data: null, errors: null });
    }

    const lead = await Institution.findById(id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found', data: null, errors: null });
    }

    // Soft delete — set deletedAt timestamp
    lead.deletedAt = new Date();
    await lead.save();

    return res.status(200).json({
      success: true,
      message: 'Lead soft deleted successfully',
      data: null,
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/leads/:id/regenerate-ai
const regenerateLeadAI = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID', data: null, errors: null });
    }

    const lead = await Institution.findById(id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found', data: null, errors: null });
    }

    const aiResults = await scoreLead(lead);
    lead.aiScore = aiResults.score;
    lead.priority = aiResults.priority;
    lead.nextBestAction = aiResults.nextBestAction;
    lead.outreachEmail = aiResults.outreachEmail;
    await lead.save();

    return res.status(200).json({
      success: true,
      message: 'AI lead scoring regenerated successfully',
      data: lead,
      errors: null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getLeads, getLeadById, createLead, updateLead, deleteLead, getStats, regenerateLeadAI };
