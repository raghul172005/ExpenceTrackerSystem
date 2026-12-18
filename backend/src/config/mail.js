const nodemailer = require('nodemailer');
const { env } = require('./env');

let cachedTransporter = null;

/**
 * Returns true when real SMTP host, user, and password are all configured.
 * @returns {boolean}
 */
function hasSmtpCredentials() {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

/**
 * Returns a configured Nodemailer transporter.
 * Uses real SMTP (e.g., Gmail) when credentials are present; otherwise creates
 * a temporary Ethereal test account in development mode.
 *
 * @returns {Promise<{ transporter: import('nodemailer').Transporter, isEthereal: boolean }>}
 */
async function getMailTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  if (hasSmtpCredentials()) {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    await transporter.verify();
    cachedTransporter = { transporter, isEthereal: false };
    return cachedTransporter;
  }

  if (env.nodeEnv !== 'development') {
    throw new Error(
      'SMTP configuration (SMTP_HOST, SMTP_USER, SMTP_PASS) is required in production.'
    );
  }

  const testAccount = await nodemailer.createTestAccount();
  const transporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  console.log(`Nodemailer Ethereal test account ready: ${testAccount.user}`);
  cachedTransporter = { transporter, isEthereal: true };
  return cachedTransporter;
}

module.exports = { getMailTransporter, hasSmtpCredentials };
