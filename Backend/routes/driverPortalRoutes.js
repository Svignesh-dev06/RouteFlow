const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  getDriverProfile,
  updateDriverProfile,
  uploadDriverProfileImage,
} = require('../controllers/driverPortalController');

const router = express.Router();

router.use(protect, authorize('driver'));
router.route('/profile').get(getDriverProfile).put(updateDriverProfile);
router.post('/profile/image', upload.single('profileImage'), uploadDriverProfileImage);

module.exports = router;
