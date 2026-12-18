const http = require('http');
const app = require('./src/app');
const { env, validateEnv } = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');
const { hasSmtpCredentials } = require('./src/config/mail');

let server;

/**
 * Validates configuration, connects to MongoDB, and starts the HTTP server.
 */
async function startServer() {
  validateEnv();
  await connectDB();

  if (hasSmtpCredentials()) {
    console.log(`Email transport: Real SMTP (${env.smtpHost} as ${env.smtpUser})`);
  } else {
    console.log(
      'Email transport: Dev preview mode (add SMTP_USER and SMTP_PASS in backend/.env for real Gmail delivery)'
    );
  }

  server = http.createServer(app);
  server.listen(env.port, () => {
    console.log(
      `Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
    );
  });
}

/**
 * Gracefully shuts down the HTTP server and MongoDB connection on termination signals.
 * @param {string} signal - OS termination signal received
 */
async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((error) => {
  console.error(`Failed to start server: ${error.message}`);
  process.exit(1);
});
