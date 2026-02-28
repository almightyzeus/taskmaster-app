const nodemailer = require('nodemailer');

/**
 * Initialize email transporter
 */
let transporter;

const initializeEmailService = () => {
  // Check if email service is configured
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('Email service not configured. Notifications will be logged instead.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT || 587,
    secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  return transporter;
};

/**
 * Send task assignment notification
 */
const sendTaskAssignmentEmail = async (recipientEmail, taskTitle, assignerName, taskId) => {
  if (!transporter) {
    console.log(`[EMAIL] Task assignment notification for ${recipientEmail}: ${taskTitle} assigned by ${assignerName}`);
    return true;
  }

  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: recipientEmail,
      subject: `New Task Assigned: ${taskTitle}`,
      html: `
        <h2>New Task Assigned</h2>
        <p>Hello,</p>
        <p><strong>${assignerName}</strong> has assigned you a new task:</p>
        <h3>${taskTitle}</h3>
        <p>
          <a href="${process.env.FRONTEND_URL}/tasks/${taskId}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            View Task
          </a>
        </p>
        <p>Best regards,<br>TaskMaster Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error('Error sending task assignment email:', err.message);
    return false;
  }
};

/**
 * Send comment notification email
 */
const sendCommentNotificationEmail = async (recipientEmail, taskTitle, commenterName, commentText, taskId) => {
  if (!transporter) {
    console.log(`[EMAIL] Comment notification for ${recipientEmail}: ${commenterName} commented on ${taskTitle}`);
    return true;
  }

  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: recipientEmail,
      subject: `New Comment on: ${taskTitle}`,
      html: `
        <h2>New Comment on Your Task</h2>
        <p>Hello,</p>
        <p><strong>${commenterName}</strong> commented on the task <strong>${taskTitle}</strong>:</p>
        <blockquote style="border-left: 4px solid #007bff; padding-left: 10px; margin: 15px 0;">
          ${commentText}
        </blockquote>
        <p>
          <a href="${process.env.FRONTEND_URL}/tasks/${taskId}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            View Task
          </a>
        </p>
        <p>Best regards,<br>TaskMaster Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error('Error sending comment notification email:', err.message);
    return false;
  }
};

/**
 * Send task status update email
 */
const sendStatusUpdateEmail = async (recipientEmail, taskTitle, newStatus, updatedByName, taskId) => {
  if (!transporter) {
    console.log(`[EMAIL] Status update for ${recipientEmail}: ${taskTitle} status changed to ${newStatus} by ${updatedByName}`);
    return true;
  }

  try {
    const statusColors = {
      'open': '#ff6b6b',
      'in-progress': '#ffd43b',
      'completed': '#51cf66'
    };

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: recipientEmail,
      subject: `Task Status Updated: ${taskTitle}`,
      html: `
        <h2>Task Status Update</h2>
        <p>Hello,</p>
        <p><strong>${updatedByName}</strong> updated the status of <strong>${taskTitle}</strong>:</p>
        <p style="margin: 20px 0;">
          <span style="background-color: ${statusColors[newStatus] || '#007bff'}; color: white; padding: 8px 16px; border-radius: 4px; font-weight: bold;">
            ${newStatus.toUpperCase()}
          </span>
        </p>
        <p>
          <a href="${process.env.FRONTEND_URL}/tasks/${taskId}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            View Task
          </a>
        </p>
        <p>Best regards,<br>TaskMaster Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error('Error sending status update email:', err.message);
    return false;
  }
};

/**
 * Send team invitation email
 */
const sendTeamInvitationEmail = async (recipientEmail, teamName, inviterName, teamId) => {
  if (!transporter) {
    console.log(`[EMAIL] Team invitation for ${recipientEmail}: ${inviterName} invited you to ${teamName}`);
    return true;
  }

  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: recipientEmail,
      subject: `You've been invited to join ${teamName}`,
      html: `
        <h2>Team Invitation</h2>
        <p>Hello,</p>
        <p><strong>${inviterName}</strong> has invited you to join the team:</p>
        <h3>${teamName}</h3>
        <p>Accept this invitation and start collaborating with your team!</p>
        <p>
          <a href="${process.env.FRONTEND_URL}/teams/${teamId}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            View Team
          </a>
        </p>
        <p>Best regards,<br>TaskMaster Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    console.error('Error sending team invitation email:', err.message);
    return false;
  }
};

module.exports = {
  initializeEmailService,
  sendTaskAssignmentEmail,
  sendCommentNotificationEmail,
  sendStatusUpdateEmail,
  sendTeamInvitationEmail
};
