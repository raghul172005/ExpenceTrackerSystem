const nodemailer = require('nodemailer');
const { env } = require('../config/env');
const { getMailTransporter, hasSmtpCredentials } = require('../config/mail');

/**
 * Sends an email using the configured transporter.
 * In development without SMTP credentials, falls back to Ethereal or logs the
 * message locally if offline.
 *
 * @param {Object} options
 * @param {string} options.to - Recipient email address
 * @param {string} options.subject - Email subject
 * @param {string} options.text - Plain-text email body
 * @param {string} options.html - HTML email body
 */
async function sendEmail({ to, subject, text, html }) {
  const fromAddress =
    env.emailFrom ||
    (env.smtpUser
      ? `Expense Tracker <${env.smtpUser}>`
      : 'Expense Tracker <no-reply@expensetracker.local>');

  try {
    const { transporter, isEthereal } = await getMailTransporter();
    const info = await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      text,
      html,
    });

    if (isEthereal) {
      console.log(
        `[Ethereal Email Preview] ${nodemailer.getTestMessageUrl(info)}`
      );
      if (env.nodeEnv === 'development') {
        console.log(`[DEV EMAIL CONTENT] To: ${to}\n${text}`);
      }
    } else {
      console.log(`[SMTP Email Sent] To: ${to} (messageId: ${info.messageId})`);
    }
  } catch (error) {
    // Allow local development testing even if offline or SMTP is not set up
    if (env.nodeEnv === 'development' && !hasSmtpCredentials()) {
      console.warn(
        `[DEV EMAIL FALLBACK] Could not reach SMTP/Ethereal (${error.message}).`
      );
      console.log(`To: ${to}\nSubject: ${subject}\n${text}`);
      return;
    }

    throw error;
  }
}

/**
 * Sends a 6-digit OTP email to verify a newly registered account.
 *
 * @param {Object} params
 * @param {string} params.to - User email address
 * @param {string} params.fullName - User full name
 * @param {string} params.otp - 6-digit numeric OTP
 */
async function sendVerificationOtpEmail({ to, fullName, otp }) {
  const subject = 'Your Expense Tracker Verification Code (OTP)';
  const text = [
    `Hi ${fullName},`,
    '',
    'Welcome to Expense Tracker! Use the 6-digit OTP below to verify your email address:',
    '',
    `OTP Code: ${otp}`,
    '',
    'This OTP expires in 10 minutes.',
    'If you did not create an account, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #1F53F0; margin-bottom: 8px;">Expense Tracker</h2>
      <p>Hi <strong>${fullName}</strong>,</p>
      <p>Welcome to Expense Tracker! Enter the 6-digit OTP below to verify your email address:</p>
      <div style="margin: 24px 0; padding: 18px; background-color: #EEF3FF; border-radius: 12px; text-align: center;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1F53F0;">
          ${otp}
        </span>
      </div>
      <p style="color: #6B7280; font-size: 13px;">This code will expire in <strong>10 minutes</strong>. Do not share it with anyone.</p>
    </div>
  `;

  await sendEmail({ to, subject, text, html });
}

module.exports = {
  sendEmail,
  sendVerificationOtpEmail,
};
