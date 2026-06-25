require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./database');
const { User, Institution } = require('../models');

async function seed() {
  try {
    await connectDB();
    console.log('Connected to MongoDB. Starting seed process...');

    // Clear existing data
    await User.deleteMany({});
    await Institution.deleteMany({});
    console.log('Existing collections cleared.');

    // Hash passwords
    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('admin123', salt);
    const salesPassword = await bcrypt.hash('sales123', salt);

    // Create users
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@academia.edu',
      password: adminPassword,
      role: 'admin',
    });

    const salesRep = await User.create({
      name: 'Sarah Jenkins',
      email: 'sarah.j@academia.edu',
      password: salesPassword,
      role: 'sales_rep',
    });

    console.log('Users seeded:');
    console.log(`  Admin:    ${admin.email}    (Password: admin123)`);
    console.log(`  Sales Rep: ${salesRep.email} (Password: sales123)`);

    // 10 Sample Institutions
    const sampleInstitutions = [
      {
        name: 'MIT School of Engineering',
        location: 'Boston, USA',
        contactPerson: 'Dr. John Doe',
        email: 'mit.eng@example.com',
        phone: '+1 555-0101',
        institutionType: 'Engineering',
        studentStrength: 4500,
        programInterest: 'AI & Data Science Curriculum Integration',
        leadSource: 'website',
        status: 'New Lead',
        priority: 'High',
        aiScore: 88,
        nextBestAction: 'Send syllabus overview and project case studies',
        outreachEmail: "Hi Dr. Doe, let's discuss AI alignment for your curriculum...",
        assignedTo: salesRep._id,
      },
      {
        name: 'Harvard Business School',
        location: 'Boston, USA',
        contactPerson: 'Dean Robert Smith',
        email: 'hbs.dean@example.com',
        phone: '+1 555-0102',
        institutionType: 'Management',
        studentStrength: 3200,
        programInterest: 'Executive MBA Collaboration',
        leadSource: 'linkedin',
        status: 'Contacted',
        priority: 'High',
        aiScore: 92,
        nextBestAction: 'Confirm attendance for upcoming virtual demo',
        outreachEmail: 'Hi Dean Smith, following up on our executive program offerings...',
        assignedTo: salesRep._id,
      },
      {
        name: 'Stanford Medical School',
        location: 'Stanford, USA',
        contactPerson: 'Dr. Elizabeth Blackwell',
        email: 'stanford.med@example.com',
        phone: '+1 555-0103',
        institutionType: 'Medical',
        studentStrength: 2800,
        programInterest: 'Clinical Informatics Training Modules',
        leadSource: 'referral',
        status: 'Meeting Scheduled',
        priority: 'High',
        aiScore: 95,
        nextBestAction: 'Prepare custom pricing deck for Medical Department',
        outreachEmail: 'Hi Dr. Blackwell, looking forward to our scheduled discussion...',
        assignedTo: salesRep._id,
      },
      {
        name: 'Royal College of Arts',
        location: 'London, UK',
        contactPerson: 'Arthur Dent',
        email: 'rca.arts@example.com',
        phone: '+44 20 7946 0192',
        institutionType: 'Arts',
        studentStrength: 1500,
        programInterest: 'Advanced UX Design Bootcamps',
        leadSource: 'event',
        status: 'Proposal Sent',
        priority: 'Medium',
        aiScore: 72,
        nextBestAction: 'Follow up on proposal review status next Tuesday',
        outreachEmail: 'Hi Arthur, here is the modified proposal for design training...',
        assignedTo: salesRep._id,
      },
      {
        name: 'Delhi College of Engineering',
        location: 'New Delhi, India',
        contactPerson: 'Prof. Rajesh Kumar',
        email: 'dce.eng@example.com',
        phone: '+91 11 2789 0111',
        institutionType: 'Engineering',
        studentStrength: 6000,
        programInterest: 'Full Stack Development Bootcamps',
        leadSource: 'cold_outreach',
        status: 'Negotiation',
        priority: 'Medium',
        aiScore: 68,
        nextBestAction: 'Discuss group volume license pricing discounts',
        outreachEmail: 'Dear Prof. Kumar, following up on our contract negotiation...',
        assignedTo: salesRep._id,
      },
      {
        name: 'London School of Economics',
        location: 'London, UK',
        contactPerson: 'Sarah Pezzini',
        email: 'lse.admin@example.com',
        phone: '+44 20 7946 0112',
        institutionType: 'Tier1',
        studentStrength: 8500,
        programInterest: 'Finance & Computational Economics Bundles',
        leadSource: 'website',
        status: 'Closed',
        priority: 'High',
        aiScore: 99,
        nextBestAction: 'Initiate curriculum onboarding and LMS setup',
        outreachEmail: "Welcome onboard LSE! Let's setup your license configurations...",
        assignedTo: admin._id,
      },
      {
        name: 'Paris Arts Academy',
        location: 'Paris, France',
        contactPerson: 'Jean-Luc Picard',
        email: 'paris.arts@example.com',
        phone: '+33 1 42 27 78 90',
        institutionType: 'Arts',
        studentStrength: 1200,
        programInterest: 'Digital Illustration Workshops',
        leadSource: 'event',
        status: 'New Lead',
        priority: 'Low',
        aiScore: 45,
        nextBestAction: 'Add to marketing newsletter list',
        outreachEmail: 'Dear Jean-Luc, we invite you to view our digital design catalog...',
        assignedTo: salesRep._id,
      },
      {
        name: 'Tokyo Tech University',
        location: 'Tokyo, Japan',
        contactPerson: 'Kenji Sato',
        email: 'tokyotech@example.com',
        phone: '+81 3 5555 0143',
        institutionType: 'Tier1',
        studentStrength: 12000,
        programInterest: 'Advanced Robotics Curriculum & Lab Materials',
        leadSource: 'linkedin',
        status: 'Contacted',
        priority: 'High',
        aiScore: 84,
        nextBestAction: 'Schedule joint engineering call with technical staff',
        outreachEmail: 'Hi Kenji, following up on our conversation about robotics integration...',
        assignedTo: salesRep._id,
      },
      {
        name: 'St. Jude College of Nursing',
        location: 'Memphis, USA',
        contactPerson: 'Mary Watson',
        email: 'stjude.edu@example.com',
        phone: '+1 555-0104',
        institutionType: 'Tier2',
        studentStrength: 2400,
        programInterest: 'Nursing Assistant Certification programs',
        leadSource: 'cold_outreach',
        status: 'New Lead',
        priority: 'Medium',
        aiScore: 58,
        nextBestAction: 'Follow up on cold email regarding state standards alignment',
        outreachEmail: 'Hi Mary, here are our nursing curriculum alignment parameters...',
        assignedTo: salesRep._id,
      },
      {
        name: 'Munich School of Management',
        location: 'Munich, Germany',
        contactPerson: 'Hans Gruber',
        email: 'mms@example.com',
        phone: '+49 89 2019 0188',
        institutionType: 'Management',
        studentStrength: 1800,
        programInterest: 'Corporate Strategy Modules',
        leadSource: 'website',
        status: 'Closed',
        priority: 'Medium',
        aiScore: 90,
        nextBestAction: 'Setup quarterly review call',
        outreachEmail: 'Hi Hans, congratulations on completing your first program tier...',
        assignedTo: admin._id,
      },
    ];

    await Institution.insertMany(sampleInstitutions);
    console.log('10 sample institutions seeded successfully.');
    console.log('\nSeed complete. You can now start the server.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
