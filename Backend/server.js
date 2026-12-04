const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const customerPortalRoutes = require('./routes/customerPortalRoutes');
const providerPortalRoutes = require('./routes/providerPortalRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const driverRoutes = require('./routes/driverRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const routeRoutes = require('./routes/routeRoutes');
const deliveryProofRoutes = require('./routes/deliveryProofRoutes');
const autoAssignRoutes = require('./routes/autoAssignRoutes');
const exportRoutes = require('./routes/exportRoutes');

const app = express();
const server = http.createServer(app);
const allowedOrigins = [
  ...(process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()),
  ...(process.env.VERCEL ? ['https://route-flow-self.vercel.app'] : []),
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
});

// Store connected users for real-time notifications
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('register-user', (userId) => {
    connectedUsers.set(userId, socket.id);
    socket.join(`user-${userId}`);
    console.log(`User ${userId} registered with socket ${socket.id}`);
  });

  socket.on('join-shipment-room', (shipmentId) => {
    socket.join(`shipment-${shipmentId}`);
    console.log(`Socket ${socket.id} joined shipment room ${shipmentId}`);
  });

  socket.on('update-location', ({ shipmentId, latitude, longitude, currentLocation }) => {
    io.to(`shipment-${shipmentId}`).emit('location-updated', {
      shipmentId,
      latitude,
      longitude,
      currentLocation,
      timestamp: new Date(),
    });
  });

  socket.on('disconnect', () => {
    for (const [userId, sockId] of connectedUsers.entries()) {
      if (sockId === socket.id) {
        connectedUsers.delete(userId);
        break;
      }
    }
    console.log('User disconnected:', socket.id);
  });
});

app.set('io', io);
app.set('connectedUsers', connectedUsers);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(apiLimiter);
app.use((req, res, next) => {
  const methodsWithBody = ['POST', 'PUT', 'PATCH'];
  if (
    req.path.startsWith('/api/') &&
    methodsWithBody.includes(req.method) &&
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
app.use('/api/provider', providerPortalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/drivers', driverRoutes);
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

if (process.env.VERCEL) {
  module.exports = server;
} else {
  startLocalServer().catch(() => {
    console.error('Backend startup failed. Verify MONGO_URI and JWT_SECRET configuration.');
    process.exit(1);
  });
}
