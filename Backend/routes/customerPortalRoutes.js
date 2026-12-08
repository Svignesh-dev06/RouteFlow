const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  getCustomerDashboard,
  getAvailableProviders,
  getMyShipments,
  getMyShipmentById,
  bookShipment,
  cancelMyShipment,
  getMyAddresses,
  createMyAddress,
  updateMyAddress,
  deleteMyAddress,
  getMyProfile,
  updateMyProfile,
  uploadCustomerProfileImage,
  getMyTickets,
  createMyTicket,
  replyToMyTicket,
} = require('../controllers/customerPortalController');

const router = express.Router();

router.use(protect, authorize('customer'));

router.get('/dashboard', getCustomerDashboard);
router.get('/providers', getAvailableProviders);

router.route('/shipments').get(getMyShipments).post(bookShipment);
router.get('/shipments/:id', getMyShipmentById);
router.patch('/shipments/:id/cancel', cancelMyShipment);

router.route('/addresses').get(getMyAddresses).post(createMyAddress);
router.route('/addresses/:id').put(updateMyAddress).delete(deleteMyAddress);

router.route('/profile').get(getMyProfile).put(updateMyProfile);
router.post('/profile/image', protect, authorize('customer'), upload.single('profileImage'), uploadCustomerProfileImage);

router.route('/support').get(getMyTickets).post(createMyTicket);
router.post('/support/:id/reply', replyToMyTicket);

module.exports = router;
