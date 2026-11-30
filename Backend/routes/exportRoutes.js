const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { exportShipmentsCSV } = require('../controllers/exportController');

const router = express.Router();

router.use(protect, authorize('admin', 'manager'));
router.get('/shipments/export', exportShipmentsCSV);

module.exports = router;