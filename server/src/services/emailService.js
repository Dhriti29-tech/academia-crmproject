const nodemailer = require('nodemailer');
require('dotenv').config();

// Setup transporter pointing to SendGrid SMTP
const transporter = nodemailer.createTransport({
  host: 'smtp.sendgrid.net',
  port: 587,
  auth: {
    user: 'apikey',
    pass: process.env.SENDGRID_API_KEY || 'mock_sendgrid_key'
  }
});

async function sendFollowUpReminder(task, institution, user) {
  const mailOptions = {
    from: 'no-reply@academia.edu',
    to: user.email,
    subject: `Task Reminder: ${task.title} for ${institution.name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded-lg: 8px;">
        <h2 style="color: #4f46e5; border-bottom: 2px solid #f1f5f9; padding-bottom: 10px;">CRM Task Reminder</h2>
        <p>Hello <strong>${user.name}</strong>,</p>
        <p>This is an automated reminder to follow up on the following task:</p>
        <div style="background-color: #f8fafc; padding: 15px; border-left: 4px solid #4f46e5; margin: 15px 0;">
          <p style="margin: 0 0 10px 0;"><strong>Task Title:</strong> ${task.title}</p>
          <p style="margin: 0 0 10px 0;"><strong>Description:</strong> ${task.description || 'No description provided'}</p>
          <p style="margin: 0 0 10px 0;"><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleString()}</p>
          <p style="margin: 0;"><strong>Associated Lead:</strong> ${institution.name} (${institution.location})</p>
        </div>
        <p>Please log into the CRM and update the task status once complete.</p>
        <p style="font-size: 11px; color: #94a3b8; margin-top: 30px;">This is an automated notification, please do not reply directly.</p>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Task follow-up reminder email sent successfully to ${user.email} (MessageID: ${info.messageId})`);
    return info;
  } catch (error) {
    console.error(`Failed to send follow-up reminder email to ${user.email}:`, error.message);
    // Suppress crash in dev, return a mock response
    return { mock: true, messageId: 'mock-id' };
  }
}

async function sendLeadAssigned(institution, user) {
  const mailOptions = {
    from: 'no-reply@academia.edu',
    to: user.email,
    subject: `New Lead Assigned: ${institution.name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded-lg: 8px;">
        <h2 style="color: #4f46e5; border-bottom: 2px solid #f1f5f9; padding-bottom: 10px;">New Lead Assignment</h2>
        <p>Hello <strong>${user.name}</strong>,</p>
        <p>A new prospective student pipeline lead has been assigned to you:</p>
        <div style="background-color: #f8fafc; padding: 15px; border-left: 4px solid #10b981; margin: 15px 0;">
          <p style="margin: 0 0 10px 0;"><strong>Institution:</strong> ${institution.name}</p>
          <p style="margin: 0 0 10px 0;"><strong>Location:</strong> ${institution.location}</p>
          <p style="margin: 0 0 10px 0;"><strong>Contact Person:</strong> ${institution.contactPerson}</p>
          <p style="margin: 0 0 10px 0;"><strong>Program Interest:</strong> ${institution.programInterest}</p>
          <p style="margin: 0 0 10px 0;"><strong>Student Strength:</strong> ${institution.studentStrength} students</p>
          <p style="margin: 0;"><strong>AI Lead Score:</strong> ${institution.aiScore || 50}/100</p>
        </div>
        <p>Please review the details in the dashboard and coordinate outreach.</p>
        <p style="font-size: 11px; color: #94a3b8; margin-top: 30px;">This is an automated notification, please do not reply directly.</p>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Lead assignment email sent successfully to ${user.email} (MessageID: ${info.messageId})`);
    return info;
  } catch (error) {
    console.error(`Failed to send lead assignment email to ${user.email}:`, error.message);
    // Suppress crash in dev, return a mock response
    return { mock: true, messageId: 'mock-id' };
  }
}

module.exports = {
  sendFollowUpReminder,
  sendLeadAssigned
};
