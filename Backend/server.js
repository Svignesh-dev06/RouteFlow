const path = require('path');
const http = require('http');

require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const customerPortalRoutes = require('./routes/customerPortalRoutes');
const customerRoutes = require('./routes/customerRoutes');
const providerPortalRoutes = require('./routes/providerPortalRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const driverRoutes = require('./routes/driverRoutes');
const driverPortalRoutes = require('./routes/driverPortalRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const routeRoutes = require('./routes/routeRoutes');
const deliveryProofRoutes = require('./routes/deliveryProofRoutes');
const autoAssignRoutes = require('./routes/autoAssignRoutes');
const exportRoutes = require('./routes/exportRoutes');

const app = express();
const server = http.createServer(app);

// Trust proxy — required for Vercel X-Forwarded-For header
app.set('trust proxy', 1);

// CORS origins — allow frontend + local dev
const allowedOrigins = [
  ...(process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()),
  'https://route-flow-self.vercel.app',
].filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(apiLimiter);
app.use((req, res, next) => {
  const methodsWithBody = ['POST', 'PUT', 'PATCH'];
  if (
    req.path.startsWith('/api/') &&
    methodsWithBody.includes(req.method) &&
    !req.is('multipart/form-data') &&
    (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))
  ) {
    return res.status(400).json({ success: false, message: 'A JSON request body is required' });
  }
  next();
});

app.get('/api/health', async (req, res) => {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: 'Backend JWT_SECRET is not configured.' });
  }
  if (!process.env.MONGO_URI) {
    return res.status(503).json({ success: false, message: 'Backend MONGO_URI is not configured.' });
  }

  try {
    await connectDB();
  } catch (error) {
    console.error('MongoDB health check failed:', error.name || 'DatabaseError');
    return res.status(503).json({
      success: false,
      message: 'MongoDB connection failed. Check Atlas credentials and Vercel network access.',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'RouteFlow API and database are ready',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', async (req, res, next) => {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: 'Backend JWT_SECRET is not configured.' });
  }
  if (!process.env.MONGO_URI) {
    return res.status(503).json({ success: false, message: 'Backend MONGO_URI is not configured.' });
  }

  try {
    await connectDB();
    return next();
  } catch (error) {
    return next(error);
  }
});

// API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/customer', customerPortalRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/provider', providerPortalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/driver', driverPortalRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/delivery-proof', deliveryProofRoutes);
app.use('/api/auto-assign', autoAssignRoutes);
app.use('/api/export', exportRoutes);

// Global error handler — must be last
app.use(errorHandler);

app.get('/', (req, res) => {
  res.send('Welcome to the RouteFlow API');
});

// Export app for Vercel serverless
module.exports = app;

// Local development server
if (!process.env.VERCEL) {
  const startLocalServer = async () => {
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured. Set it in Backend/.env.');
      process.exit(1);
    }

    await connectDB();
    const port = process.env.PORT || 5000;
    server.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  };

  startLocalServer().catch((err) => {
    console.error('Backend startup failed:', err.message);
    process.exit(1);
  });
}
