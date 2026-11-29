const express = require('express');
const { getAllShipments, getShipmentById, createShipment, updateShipment, deleteShipment } = require('../controllers/shipmentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin', 'manager'));
router.route('/').get(getAllShipments).post(createShipment);
router.route('/:id').get(getShipmentById).put(updateShipment).delete(deleteShipment);

module.exports = router;
