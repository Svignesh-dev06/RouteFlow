const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Provider = require('../models/Provider');
const Customer = require('../models/Customer');
const Driver = require('../models/Driver');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact support.' });
    }

    req.user = user;

    if (user.role === 'provider') {
      req.provider = await Provider.findOne({ user: user._id });
    }
    if (user.role === 'customer') {
      req.customer = await Customer.findOne({ user: user._id });
    }
    if (user.role === 'driver') {
      req.driver = await Driver.findOne({ user: user._id }).populate('provider', 'companyName');
    }

    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Not authorized for this action' });
  }
  next();
};

const requireApprovedProvider = (req, res, next) => {
  if (!req.user || req.user.role !== 'provider') {
    return res.status(403).json({ success: false, message: 'Provider account required' });
  }
  if (!req.provider) {
    return res.status(403).json({ success: false, message: 'Provider profile not found' });
  }
  if (req.provider.status !== 'approved') {
    return res.status(403).json({
      success: false,
      code: 'PROVIDER_NOT_APPROVED',
      providerStatus: req.provider.status,
      message:
        req.provider.status === 'pending'
          ? 'Your provider account is pending admin approval. Operational access is disabled until approved.'
          : req.provider.status === 'rejected'
          ? `Your provider application was rejected${req.provider.rejectionReason ? `: ${req.provider.rejectionReason}` : '.'}`
          : 'Your provider account is currently suspended.',
    });
  }
  next();
};

module.exports = { protect, authorize, requireApprovedProvider };
