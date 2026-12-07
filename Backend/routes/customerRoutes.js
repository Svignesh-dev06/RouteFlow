const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');

const router = express.Router();

// All customer CRUD operations are admin/manager only
router.use(protect, authorize('admin', 'manager'));

router.route('/').get(getAllCustomers).post(createCustomer);
router.route('/:id').get(getCustomerById).put(updateCustomer).delete(deleteCustomer);

module.exports = router;