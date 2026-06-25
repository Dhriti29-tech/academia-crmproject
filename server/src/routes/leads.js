const express = require('express');
const { 
  getLeads, 
  getLeadById, 
  createLead, 
  updateLead, 
  deleteLead, 
  getStats,
  regenerateLeadAI
} = require('../controllers/leadsController');
const { protect, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createLeadSchema, updateLeadSchema } = require('../utils/schemas');

const router = express.Router();

router.get('/', protect, getLeads);
router.get('/stats', protect, getStats);
router.get('/:id', protect, getLeadById);
router.post('/', protect, validate(createLeadSchema), createLead);
router.put('/:id', protect, validate(updateLeadSchema), updateLead);
router.delete('/:id', protect, requireRole('admin'), deleteLead);
router.post('/:id/regenerate-ai', protect, regenerateLeadAI);

module.exports = router;
