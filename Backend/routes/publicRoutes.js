const express = require('express');
const {
  getPublicStats,
  trackShipmentPublic,
  getPublicProviders,
  submitContactInquiry,
} = require('../controllers/publicController');

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/track/:trackingId', trackShipmentPublic);
router.get('/providers', getPublicProviders);
router.post('/contact', submitContactInquiry);

module.exports = router;
