const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || 'RouteFlow <noreply@routeflow.io>',
      to,
      subject,
      text,
      html,
    });
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send failed:', error.message);
    return { success: false, error: error.message };
  }
};

const sendShipmentAcceptedEmail = async ({ customerEmail, customerName, providerName, trackingId }) => {
  return sendEmail({
    to: customerEmail,
    subject: `Shipment ${trackingId} Accepted - RouteFlow`,
    text: `Hello ${customerName},\n\nYour shipment ${trackingId} has been accepted by ${providerName}.\n\nTrack your shipment at: http://localhost:5173/track/${trackingId}\n\nThank you for using RouteFlow!`,
    html: `<h2>Shipment Accepted</h2><p>Hello ${customerName},</p><p>Your shipment <strong>${trackingId}</strong> has been accepted by <strong>${providerName}</strong>.</p><a href="http://localhost:5173/track/${trackingId}">Track Shipment</a>`,
  });
};

const sendShipmentDeliveredEmail = async ({ customerEmail, customerName, trackingId, deliveredDate }) => {
  return sendEmail({
    to: customerEmail,
    subject: `Shipment ${trackingId} Delivered - RouteFlow`,
    text: `Hello ${customerName},\n\nGreat news! Your shipment ${trackingId} has been delivered on ${deliveredDate}.\n\nThank you for using RouteFlow!`,
    html: `<h2>Shipment Delivered</h2><p>Hello ${customerName},</p><p>Great news! Your shipment <strong>${trackingId}</strong> has been delivered on <strong>${deliveredDate}</strong>.</p><p>Thank you for using RouteFlow!</p>`,
  });
};

const sendWelcomeEmail = async ({ to, name, role }) => {
  return sendEmail({
    to,
    subject: `Welcome to RouteFlow - ${role.charAt(0).toUpperCase() + role.slice(1)} Account`,
    text: `Hello ${name},\n\nWelcome to RouteFlow! Your ${role} account has been created successfully.\n\nGet started at: http://localhost:5173\n\nThank you for choosing RouteFlow!`,
    html: `<h2>Welcome to RouteFlow</h2><p>Hello ${name},</p><p>Welcome to RouteFlow! Your <strong>${role}</strong> account has been created successfully.</p><a href="http://localhost:5173">Get Started</a><p>Thank you for choosing RouteFlow!</p>`,
  });
};

module.exports = { sendEmail, sendShipmentAcceptedEmail, sendShipmentDeliveredEmail, sendWelcomeEmail };