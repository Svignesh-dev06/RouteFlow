const express = require('express');
const { protect } = require('../middleware/auth');
const { upload, uploadDeliveryProof, getDeliveryProof } = require('../controllers/deliveryProofController');

const router = express.Router();

router.use(protect);
router.post('/:id/delivery-proof', upload, uploadDeliveryProof);
router.get('/:id/delivery-proof', getDeliveryProof);

module.exports = router;