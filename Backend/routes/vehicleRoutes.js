const express = require('express');
const { getAllVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle } = require('../controllers/vehicleController');
const { protect, authorize, requireApprovedProvider } = require('../middleware/auth');

const requireFleetAccess = (req, res, next) => {
  if (req.user && ['admin', 'manager'].includes(req.user.role)) return next();
  if (req.user && req.user.role === 'provider') return requireApprovedProvider(req, res, next);
  return res.status(403).json({ success: false, message: 'Not authorized for fleet operations' });
};

const router = express.Router();
router.use(protect, authorize('admin', 'manager', 'provider'), requireFleetAccess);
router.route('/').get(getAllVehicles).post(createVehicle);
router.route('/:id').get(getVehicleById).put(updateVehicle).delete(deleteVehicle);

module.exports = router;
