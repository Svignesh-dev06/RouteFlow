const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { getAutoAssignOptions, autoAssignShipment } = require('../controllers/autoAssignController');

const router = express.Router();

router.use(protect, authorize('admin', 'manager', 'provider'));
router.get('/shipments/:id/auto-assign-options', getAutoAssignOptions);
router.post('/shipments/:id/auto-assign', autoAssignShipment);

module.exports = router;