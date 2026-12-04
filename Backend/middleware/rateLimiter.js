const rateLimit = require('express-rate-limit');

const { ipKeyGenerator } = require('express-rate-limit');

const getClientIp = (req) => {
  // Vercel sets X-Forwarded-For header; use the first IP in the list
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return ipKeyGenerator({ headers: { 'x-forwarded-for': forwarded } });
  }
  return ipKeyGenerator(req);
};

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientIp,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, message: 'Too many authentication attempts, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientIp,
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: { success: false, message: 'Too many upload requests, please try again after 1 hour' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientIp,
});

module.exports = { apiLimiter, authLimiter, uploadLimiter };