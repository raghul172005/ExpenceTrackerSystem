const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { env } = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const goalRoutes = require('./modules/goals/goal.routes');
const budgetRoutes = require('./modules/budgets/routes/budget.routes');
const {
  notFoundHandler,
  errorHandler,
} = require('./middlewares/error.middleware');

const app = express();

// Security HTTP headers
app.use(helmet());

// Enable Cross-Origin Resource Sharing for the configured frontend origin
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Parse incoming JSON, URL-encoded payloads, and HTTP cookies
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(cookieParser());

// API Routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/goals', goalRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/v1/budgets', budgetRoutes);
app.use('/api/budgets', budgetRoutes);

// 404 and Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
