const User = require('../models/User');

const getDriverProfile = async (req, res, next) => {
  try {
    if (!req.driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });
    res.status(200).json({ success: true, data: req.driver });
  } catch (error) {
    next(error);
  }
};

const updateDriverProfile = async (req, res, next) => {
  try {
    const driver = req.driver;
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });

    ['name', 'phone', 'address', 'availability'].forEach((field) => {
      if (req.body[field] !== undefined) driver[field] = req.body[field];
    });
    await driver.save();

    await User.findByIdAndUpdate(req.user._id, {
      name: driver.name,
      phone: driver.phone,
    });

    res.status(200).json({ success: true, message: 'Driver profile updated', data: driver });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const uploadDriverProfileImage = async (req, res, next) => {
  try {
    const driver = req.driver;
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });
    if (!req.file) return res.status(400).json({ success: false, message: 'No image file provided' });

    const profileImage = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    driver.profileImage = profileImage;
    await driver.save();
    await User.findByIdAndUpdate(req.user._id, { profileImage });

    res.status(200).json({
      success: true,
      message: 'Profile image uploaded successfully',
      data: { profileImage },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDriverProfile, updateDriverProfile, uploadDriverProfileImage };
