const mongoose = require('mongoose');

const institutionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    contactPerson: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    institutionType: {
      type: String,
      enum: ['Tier1', 'Tier2', 'Engineering', 'Management', 'Medical', 'Arts'],
      required: true,
    },
    studentStrength: {
      type: Number,
      required: true,
      min: 0,
    },
    programInterest: {
      type: String,
      required: true,
      trim: true,
    },
    leadSource: {
      type: String,
      enum: ['referral', 'website', 'cold_outreach', 'event', 'linkedin'],
      required: true,
    },
    status: {
      type: String,
      enum: ['New Lead', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Closed'],
      default: 'New Lead',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    aiScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 50,
    },
    nextBestAction: {
      type: String,
      default: null,
    },
    outreachEmail: {
      type: String,
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Soft-delete support
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Exclude soft-deleted docs from all queries by default
institutionSchema.pre(/^find/, function (next) {
  this.where({ deletedAt: null });
  next();
});

module.exports = mongoose.model('Institution', institutionSchema);
