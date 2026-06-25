const { z } = require('zod');

// MongoDB ObjectId is a 24-char hex string
const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, { message: 'Must be a valid MongoDB ObjectId' });

const registerSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters long' }),
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters long' }),
  role: z.enum(['admin', 'sales_rep']).optional().default('sales_rep'),
});

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

const createLeadSchema = z.object({
  name: z.string().min(1, { message: 'Institution name is required' }),
  location: z.string().min(1, { message: 'Location is required' }),
  contactPerson: z.string().min(1, { message: 'Contact person is required' }),
  email: z.string().email({ message: 'Invalid contact email' }),
  phone: z.string().min(1, { message: 'Contact phone number is required' }),
  institutionType: z.enum(['Tier1', 'Tier2', 'Engineering', 'Management', 'Medical', 'Arts']),
  studentStrength: z.number().int().nonnegative({ message: 'Student strength must be 0 or greater' }),
  programInterest: z.string().min(1, { message: 'Program interest is required' }),
  leadSource: z.enum(['referral', 'website', 'cold_outreach', 'event', 'linkedin']),
  status: z
    .enum(['New Lead', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Closed'])
    .optional()
    .default('New Lead'),
  priority: z.enum(['Low', 'Medium', 'High']).optional().default('Medium'),
  aiScore: z.number().int().min(0).max(100).optional().default(50),
  nextBestAction: z.string().optional(),
  outreachEmail: z.string().optional(),
  assignedTo: objectIdSchema.optional(),
});

const updateLeadSchema = createLeadSchema.partial();

module.exports = { registerSchema, loginSchema, createLeadSchema, updateLeadSchema };
