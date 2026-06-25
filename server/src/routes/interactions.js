const express = require('express');
const mongoose = require('mongoose');
const { Interaction } = require('../models');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/interactions?institutionId=x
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

    const interactions = await Interaction.find({ institutionId }).sort({ date: -1 });
    return res.status(200).json({ success: true, message: 'Interactions retrieved successfully', data: interactions, errors: null });
  } catch (error) {
    next(error);
  }
});

// POST /api/interactions
router.post('/', protect, async (req, res, next) => {
  try {
    const { type, notes, date, institutionId } = req.body;

    if (!type || !notes || !institutionId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required interaction fields (type, notes, institutionId)',
        data: null,
        errors: null,
      });
    }

    const interaction = await Interaction.create({
      type,
      notes,
      date: date || new Date(),
      institutionId,
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, message: 'Interaction logged successfully', data: interaction, errors: null });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
