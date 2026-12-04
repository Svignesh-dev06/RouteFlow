const express = require('express');
const { protect, authorize, requireApprovedProvider } = require('../middleware/auth');
const {
  getProviderProfile,
  updateProviderProfile,
  getProviderDashboard,
  getIncomingRequests,
  acceptShipmentRequest,
  rejectShipmentRequest,
  getProviderShipments,
  updateProviderShipment,
  getProviderAnalytics,
} = require('../controllers/providerPortalController');
const {
  uploadDeliveryProof,
  getDeliveryProof,
  downloadDeliveryProof,
} = require('../controllers/deliveryProofController');

const router = express.Router();

router.use(protect, authorize('provider'));

// Profile & approval status are accessible before approval
router.route('/profile').get(getProviderProfile).put(updateProviderProfile);

// Operational endpoints require admin approval
router.use(requireApprovedProvider);
router.get('/dashboard', getProviderDashboard);
router.get('/requests', getIncomingRequests);
router.patch('/requests/:id/accept', acceptShipmentRequest);
router.patch('/requests/:id/reject', rejectShipmentRequest);
router.get('/shipments', getProviderShipments);
router.patch('/shipments/:id', updateProviderShipment);
router.get('/analytics', getProviderAnalytics);

// Delivery Proof
router.post('/shipments/:id/delivery-proof', uploadDeliveryProof);
router.get('/shipments/:id/delivery-proof', getDeliveryProof);
router.get('/shipments/:id/delivery-proof/file', downloadDeliveryProof);

module.exports = router;
