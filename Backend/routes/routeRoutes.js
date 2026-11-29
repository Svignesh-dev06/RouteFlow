const express = require('express');
const { getAllRoutes, getRouteById, createRoute, updateRoute, deleteRoute } = require('../controllers/routeController');
const { protect, authorize, requireApprovedProvider } = require('../middleware/auth');

const requireFleetAccess = (req, res, next) => {
  if (req.user && ['admin', 'manager'].includes(req.user.role)) return next();
  if (req.user && req.user.role === 'provider') return requireApprovedProvider(req, res, next);
  return res.status(403).json({ success: false, message: 'Not authorized for route operations' });
};

const router = express.Router();
router.use(protect, authorize('admin', 'manager', 'provider'), requireFleetAccess);
router.route('/').get(getAllRoutes).post(createRoute);
router.route('/:id').get(getRouteById).put(updateRoute).delete(deleteRoute);

module.exports = router;
