const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getAdminDashboard,
  getProviders,
  approveProvider,
  rejectProvider,
  suspendProvider,
  getAdminCustomers,
  toggleCustomerStatus,
  deleteAdminCustomer,
  getAdminShipments,
  adminUpdateShipment,
  deleteAdminShipment,
  getAdminAnalytics,
  getAdminActivity,
  getAdminReportsData,
  updateTicketAdmin,
  updateInquiryAdmin,
  getPlatformSettings,
  updatePlatformSettings,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);

router.get('/providers', getProviders);
router.patch('/providers/:id/approve', approveProvider);
router.patch('/providers/:id/reject', rejectProvider);
router.patch('/providers/:id/suspend', suspendProvider);

router.get('/customers', getAdminCustomers);
router.patch('/customers/:id/toggle-status', toggleCustomerStatus);
router.delete('/customers/:id', deleteAdminCustomer);

router.get('/shipments', getAdminShipments);
router.put('/shipments/:id', adminUpdateShipment);
router.delete('/shipments/:id', deleteAdminShipment);

router.get('/analytics', getAdminAnalytics);
router.get('/activity', getAdminActivity);
router.get('/reports', getAdminReportsData);
router.patch('/tickets/:id', updateTicketAdmin);
router.patch('/inquiries/:id', updateInquiryAdmin);

router.route('/settings').get(getPlatformSettings).put(updatePlatformSettings);

module.exports = router;
