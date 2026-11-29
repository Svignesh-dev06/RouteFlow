const { protect, authorize, requireApprovedProvider } = require('../middleware/auth');

const requireFleetAccess = (req, res, next) => {
  if (req.user && ['admin', 'manager'].includes(req.user.role)) return next();
  if (req.user && req.user.role === 'provider') return requireApprovedProvider(req, res, next);
  return res.status(403).json({ success: false, message: 'Not authorized for fleet operations' });
};

const express = require('express');
const { getAllDrivers, getDriverById, createDriver, updateDriver, deleteDriver } = require('../controllers/driverController');

const router = express.Router();
router.use(protect, authorize('admin', 'manager', 'provider'), requireFleetAccess);
router.route('/').get(getAllDrivers).post(createDriver);
router.route('/:id').get(getDriverById).put(updateDriver).delete(deleteDriver);

module.exports = router;
